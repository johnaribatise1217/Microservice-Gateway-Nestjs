import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator"
import type { ProductStatus } from "./schema/product.schema"

export class CreateProductDto {
  @IsString()
  name:string

  @IsString()
  description: string

  @IsNumber()
  @Min(0)
  price: number

  @IsOptional()
  status?: ProductStatus

  @IsOptional()
  imageUrl?: string

  @IsString()
  createdByClerkUserId: string
}

export class GetProductByIdDto{
  @IsString()
  id: string
}