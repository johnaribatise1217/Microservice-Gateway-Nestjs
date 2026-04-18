import { Controller, Get} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./decorators/current-user.decorator";
import type { UserContext } from "./types/auth.types";

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService
  ){}

  @Get('me')
  me(@CurrentUser() user : UserContext){
    return {user}
  }
}