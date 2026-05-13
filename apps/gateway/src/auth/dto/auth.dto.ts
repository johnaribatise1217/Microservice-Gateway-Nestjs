import { IsEmail, IsIn, IsOptional, IsString, MinLength } from "class-validator"

export class SignupDto {
  @IsEmail()
  email!: string
  @IsString()
    
  password!: string
  @IsString()
  firstName!: string
  @IsString()
  lastName!: string
  @IsOptional()
  @IsIn(['user', 'admin'])
  role?: 'user' | 'admin'
}

export class LoginDto {
  @IsEmail()
  email!: string
  @IsString()
  @MinLength(8)
  password!: string
}