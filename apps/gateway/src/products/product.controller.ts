import { Body, Controller, Get, HttpCode, Inject, Param, Post } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import type { UserContext } from "../auth/types/auth.types";
import { firstValueFrom } from "rxjs";
import { AdminOnly } from "../auth/decorators/admin.decorator";
import { Public } from "../auth/decorators/public.decorator";
import { mapRpcErrorToHttp } from "@app/rpc";

@Controller()
export class ProductsHttpController {
  constructor(
    //gateway talks to catalog (product) via RabbitMQ client
    @Inject('CATALOG_CLIENT') private readonly catalogClient: ClientProxy
  ){}

  @Post('products')
  @AdminOnly()
  @HttpCode(201)
  async createProduct(
    @CurrentUser() user: UserContext,
    @Body() body: {
      name:string
      description:string
      price:number
      status?:string
      imageUrl?:string
    }
  ){
    let product
    const payload = {
      name: body.name,
      description: body.description,
      price: Number(body.price),
      status: body.status,
      imageUrl: '',
      createdByClerkUserId: user.clerkUserId
    }

    // RMQ request and response pattern
    try {
      product = await firstValueFrom(
        this.catalogClient.send(
          'product.create', payload
        )
      )
      return product
    } catch (error) {
      mapRpcErrorToHttp(error)
    }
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