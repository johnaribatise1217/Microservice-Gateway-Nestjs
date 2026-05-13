import { Body, Controller, Get, Post} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./decorators/current-user.decorator";
import type { UserContext } from "./types/auth.types";
import { Public } from "./decorators/public.decorator";
import { LoginDto, SignupDto } from "./dto/auth.dto";

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService
  ){}

  @Get('me')
  me(@CurrentUser() user : UserContext){
    return {user}
  }

  @Post('signup')
  @Public()
  async signUp(
    @Body() dto: SignupDto
  ){
    return await this.authService.signUp(dto)
  }

  @Post('login')
  @Public()
  async signIn(
    @Body() dto: LoginDto
  ){
    return await this.authService.login(dto)
  }
}