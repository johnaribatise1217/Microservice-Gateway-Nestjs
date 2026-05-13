import { Injectable } from '@nestjs/common';
import { initializeCloudinary } from './cloudinary/client/cloudinary.client';
import { InjectModel } from '@nestjs/mongoose';
import { Media, MediaDocument } from './schema/media.schema';
import { Model } from 'mongoose';
import { AttachToProductId, uploadProductImageDTO } from './media.dto';
import { rpcBadRequest, rpcNotFound } from '@app/rpc';
import { UploadApiResponse } from 'cloudinary';

@Injectable()
export class MediaService {
  private readonly cloudinary = initializeCloudinary()
  constructor(
    @InjectModel(Media.name) private readonly media: Model<MediaDocument>
  ){}

  async uploadProductImage(input: uploadProductImageDTO) {
    if(!input.base64){
      rpcBadRequest('Image base64 is required')
    }
    if(!input.mimeType.startsWith('image/')){
      rpcBadRequest('Only images are allowed')
    }
    const buffer = Buffer.from(input.base64, 'base64')
    if(!buffer.length){
      rpcBadRequest('invalid image data')
    }
    const uploadResult = await new Promise<UploadApiResponse | undefined>
    ((resolve, reject) => {
      const stream = this.cloudinary.uploader.upload_stream(
        {
          folder: 'nestjs-microservice/products',
          resource_type: 'image'
        },
        (err, result) => {
          if(err) {
            reject(err)
            return
          }

          resolve(result)
        }
      )
      stream.end(buffer)
    })
    const url = uploadResult?.secure_url || uploadResult?.url
    const publicId = uploadResult?.public_id

    if(!url || !publicId){
      rpcBadRequest('upload did not return response')
    }

    const newMedia = await this.media.create({
      url, publicId, 
      uploadByUserId: input.uploadByUserId,
      productId: undefined
    })

    return {
      message: "Upload successful",
      data: {
        mediaId: String(newMedia._id),
        url,
        publicId
      }
    }
  }

  async attachToProduct(input: AttachToProductId) {
    const updated = await this.media.findByIdAndUpdate(
      input.mediaId,
      {
        $set: {
          productId: input.productId
        }
      },
      {new: true}
    )
    if(!updated){
      rpcNotFound('Media not found')
    }

    return {
      message: 'Media attached to product successfully',
      data: {
        mediaId: String(updated?._id),
        url: updated?.url,
        publicId: updated?.publicId,
        productId: updated?.productId
      }
    }
  }

  ping(){
    return {
      ok: true,
      service: 'media',
      now: new Date().toISOString()
    }
  }
}
