import { RpcErrorPayload } from "@app/rpc/types/rpc.types";
import { ArgumentsHost, Catch } from "@nestjs/common";
import { BaseRpcExceptionFilter, RpcException } from "@nestjs/microservices";
import { Response } from "express";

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
      message: "internal server error",
      details: {
        stack: exception?.stack,
        message: exception?.message,
        name: exception?.name,
        timestamp: new Date().toISOString(),
        // Include any additional context from the exception
        ...exception // spread operator to include all exception properties
      }
    }
    return super.catch(new RpcException(payload), host)
  }
}