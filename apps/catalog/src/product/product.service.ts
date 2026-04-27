import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Product, ProductDocument } from "./schema/product.schema";
import { isValidObjectId, Model } from "mongoose";
import { CreateProductDto } from "./product.dto";
import { rpcBadRequest, rpcNotFound } from "@app/rpc";

@Injectable()
export class ProductService{
  constructor(
    @InjectModel(Product.name) private readonly product: Model<ProductDocument>
  ){}

  async createNewProduct(input: CreateProductDto){
    if(!input.name || !input.description || !input.createdByClerkUserId){
      rpcBadRequest('name and description are required')
    }
    if(typeof input.price !== 'number' || Number.isNaN(input.price) || input.price < 0){
      rpcBadRequest('Price must be a valid number >= 0')
    }
    if(input.status && input.status !== "DRAFT" && input.status !== "ACTIVE"){
      rpcBadRequest("Status must be either be draft or active")
    }

    const newCreatedProduct = await this.product.create({
      name: input.name,
      description: input.description,
      price: input.price,
      status: input.status ?? 'DRAFT',
      imageUrl: input.imageUrl ?? '',
      createdByClerkUserId: input.createdByClerkUserId
    })

    return {
      message: "Product created successfully",
      data: newCreatedProduct
    }
  }

  async listProducts() {
    const existingProducts = await this.product.find().sort({createdAt: -1}).exec()
    return {
      message: "Fetched successfully",
      data: existingProducts
    }
  }

  async getProductById(input: {id: string}) {
    if(!isValidObjectId(input.id)){
      rpcBadRequest("Invalid Product ID")
    }
    const product = await this.product.findById(input.id).exec()
    if(!product){
      rpcNotFound("Product not found")
    }

    return {
      message : "Product found",
      data: product
    }
  }
}