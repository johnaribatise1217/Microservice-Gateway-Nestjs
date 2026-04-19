import { RpcErrorPayload } from "@app/rpc/types/rpc.types";
import { ArgumentsHost, Catch } from "@nestjs/common";
import { BaseRpcExceptionFilter, RpcException } from "@nestjs/microservices";
import { Response } from "express";
import { Observable } from "rxjs";

@Catch(RpcException)
export class RpcAllExceptionFilter extends BaseRpcExceptionFilter{

  catch(exception: any, host: ArgumentsHost){
    if(exception instanceof RpcException){
      return super.catch(exception,host)
    }

    const status = exception?.getStatus()
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()

    if(status === 400){
      const payload: RpcErrorPayload = {
        code: "VALIDATION_ERROR",
        message: "validation error",
        details : response
      }

      return super.catch(new RpcException(payload), host)
    }

    const payload: RpcErrorPayload = {
      code: "INTERNAL_SERVER",
      message: "internal server error"
    }

    return super.catch(new RpcException(payload), host)
  }
}