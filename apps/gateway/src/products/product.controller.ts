import { Body, Controller, Get, HttpCode, Inject, Param, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import type { UserContext } from "../auth/types/auth.types";
import { firstValueFrom } from "rxjs";
import { AdminOnly } from "../auth/decorators/admin.decorator";
import { Public } from "../auth/decorators/public.decorator";
import { mapRpcErrorToHttp } from "@app/rpc";
import { FileInterceptor } from "@nestjs/platform-express";

@Controller()
export class ProductsHttpController {
  constructor(
    //gateway talks to catalog (product) via RabbitMQ client
    @Inject('CATALOG_CLIENT') private readonly catalogClient: ClientProxy,
    @Inject('MEDIA_CLIENT') private readonly mediaClient : ClientProxy
  ){}

  @Post('products')
  @AdminOnly()
  @UseInterceptors(
    FileInterceptor('image', {
      limits: {
        fieldNameSize: 5 * 1024 * 1024
      }
    })
  )
  @HttpCode(201)
  async createProduct(
    @CurrentUser() user: UserContext,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: {
      name:string
      description:string
      price:number
      status?:string
      imageUrl?:string
    }
  ){
    let imageUrl : string | undefined
    let mediaId: string | undefined

    if(file){
      const base64 = file.buffer.toString('base64')

      try {
        const uploadResult = await firstValueFrom(
          this.mediaClient.send('media.uploadProductImage', {
            fileName: file.originalname,
            base64,
            mimeType: file.mimetype,
            uploadByUserId: user.clerkUserId
          })
        )

        imageUrl = uploadResult.data.url
        mediaId = uploadResult.data.mediaId
      } catch (error) {
        mapRpcErrorToHttp(error)
        throw error
      }
    }

    let product
    const payload = {
      name: body.name,
      description: body.description,
      price: Number(body.price),
      status: body.status,
      imageUrl,
      createdByClerkUserId: user.clerkUserId
    }

    // RMQ request and response pattern
    try {
      product = await firstValueFrom(
        this.catalogClient.send(
          'product.create', payload
        )
      )
    } catch (error) {
      mapRpcErrorToHttp(error)
      throw error
    }

    if(mediaId){
      try {
        await firstValueFrom(
          this.mediaClient.send('media.attachToProduct', {
            mediaId,
            productId : String(product._id),
            attachByUserId: user.clerkUserId
          })
        )
      } catch (error) {
        mapRpcErrorToHttp(error)
        throw error
      }
    }

    return product
  }

  @Get('products')
  @Public()
  @HttpCode(200)
  async listProducts(){
    try {
      return await firstValueFrom(
        this.catalogClient.send(
          'product.list', {}
        )
      )
    } catch (error) {
      mapRpcErrorToHttp(error)
    }
  }

  @Get('products/:id')
  @Public()
  @HttpCode(200)
  async getProductById(@Param('id') id: string){
    try {
      return this.catalogClient.send(
        'product.getById', {id}
      )
    } catch (error) {
      mapRpcErrorToHttp(error)
    }
  }
}