import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable } from "rxjs";
import { AuthService } from "../auth.service";
import { UserService } from "../../users/user.service";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";
import { REQUIRED_ROLE_KEY } from "../decorators/admin.decorator";

@Injectable()
export class JwtAuthGuard implements CanActivate{
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
    private readonly userService: UserService
  ){}

  async canActivate(
    context: ExecutionContext
  ){
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass()
    ])

    if(isPublic){
      return true
    }
    
    const req = context.switchToHttp().getRequest() as any;
    const authorization = req.headers['authorization']
    if(!authorization || typeof authorization !== 'string'){
      throw new UnauthorizedException('Missing authorization header')
    }

    //extract the token from the bearer
    const token = authorization.startsWith("Bearer ") ? authorization.slice('Bearer '.length).trim() : ''
    if(!token) {
      throw new UnauthorizedException('Missing token')
    }
    //verify the token
    const identifyAuthUser = await this.authService.verifyAndBuildContext(token)
    const dbUser = await this.userService.upsertAuthUser(identifyAuthUser)

    const user = {
      ...identifyAuthUser,
      role: dbUser.role
    }

    //attach the user to controllers so they can be read via CurrentUser decorator
    req.user = user

    const requiredRole = this.reflector.getAllAndOverride(REQUIRED_ROLE_KEY, [
      context.getHandler(), context.getClass()
    ])
    if(requiredRole === 'admin' && user.role !== 'admin'){
      throw new ForbiddenException('Admin access required')
    }

    return true
  }
  
}