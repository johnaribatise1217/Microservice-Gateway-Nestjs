import { RpcException } from "@nestjs/microservices"
import { RpcErrorPayload } from "../types/rpc.types"

export const rpcBadRequest = (message: string, details?:any): never => {
  const payload : RpcErrorPayload = {code: 'BAD_REQUEST', message, details}
  throw new RpcException(payload)
}

export const rpcValidation = (message: string, details?:any): never => {
  const payload : RpcErrorPayload = {code: 'VALIDATION_ERROR', message, details}
  throw new RpcException(payload)
}

export const rpcNotFound = (message: string, details?:any): never => {
  const payload : RpcErrorPayload = {code: 'NOT_FOUND', message, details}
  throw new RpcException(payload)
}

export const rpcUnauthorized = (message: string, details?:any): never => {
  const payload : RpcErrorPayload = {code: 'UNAUTHORIZED', message, details}
  throw new RpcException(payload)
}

export const rpcForbidden = (message: string, details?:any): never => {
  const payload : RpcErrorPayload = {code: 'FORBIDDEN', message, details}
  throw new RpcException(payload)
}

export const rpcInternalServer = (message: string, details?:any): never => {
  const payload : RpcErrorPayload = {code: 'INTERNAL_SERVER', message, details}
  throw new RpcException(payload)
}

export const rpcConflictRequest = (message: string, details?:any): never => {
  const payload : RpcErrorPayload = {code: 'CONFLICT', message, details}
  throw new RpcException(payload)
}