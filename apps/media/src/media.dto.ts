import { IsOptional, IsString } from "class-validator"

export class uploadProductImageDTO {
  @IsString()
  fileName: string
  @IsString()
  mimeType: string
  @IsString()
  base64: string
  @IsString()
  uploadByUserId: string
}

export class AttachToProductId {
  @IsString()
  mediaId: string
  @IsString()
  productId: string
  @IsOptional()
  @IsString()
  attachedByUserId?: string
}