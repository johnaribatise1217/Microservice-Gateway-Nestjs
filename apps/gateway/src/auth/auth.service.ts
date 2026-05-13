import { createClerkClient, verifyToken } from "@clerk/backend";
import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { UserContext } from "./types/auth.types";
import { LoginDto, SignupDto } from "./dto/auth.dto";
import { User, UserDocument } from "../users/schema/user.schema";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";

@Injectable()
export class AuthService{
  constructor(
    @InjectModel(User.name) private readonly user: Model<UserDocument>
  ){}

  private readonly clerk = createClerkClient({
    secretKey: process.env.CLERK_SECRET_KEY,
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY
  })

  private jwtVerifyOptions(): Record<string, any> {
    return {
      secretKey: process.env.CLERK_SECRET_KEY
    }
  }

  private extractRole(payload: any) : 'user' | 'admin' {
    const role = 
      payload?.publicMetadata?.role ?? 
      payload?.metadata?.role ??
      payload?.role ??
      'user'

    return role === 'admin' ? 'admin' : 'user'
  }

  async createUser(input: SignupDto) : Promise<UserDocument> {
    let clerkUser : any
    try {
      clerkUser = await this.clerk.users.createUser({
        emailAddress: [input.email],
        password: input.password,
        firstName: input.firstName,
        lastName: input.lastName,
        publicMetadata: {role: input.role }
      })
    } catch (error: any) {
      const msg: string = error?.errors?.[0]?.message ?? error?.message ?? 'Failed to create user'
      if(msg.toLowerCase().includes('already')) {
        throw new ConflictException('User with this email already exists')
      }
      throw new BadRequestException(`Clerk user creation failed: ${msg}`)
    }

    const primaryEmail = 
      clerkUser.emailAddresses.find(
        (e: any) => e.id === clerkUser.primaryEmailAddressId
      )?.emailAddress ??
      clerkUser.emailAddresses[0]?.emailAddress ?? ''

    const fullName = 
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ') ||
      primaryEmail

    return await this.user.findOneAndUpdate(
      { clerkUserId: clerkUser.id },
      {
        clerkUserId: clerkUser.id,
        password: input.password,
        email: primaryEmail,
        name: fullName,
        role: input.role,
        lastSeenAt: new Date()
      },
      { upsert: true, new: true }
    ) 
  }

  async signUp(dto: SignupDto) : Promise<{message: string , data: any}> {
    await this.createUser(dto)
    return {
      message: 'User created successfully',
      data: null
    }
  }

  async login(dto: LoginDto) : Promise<{message: string , data: any}> {
    const {email, password} = dto
    const clerkUsers = await this.clerk.users.getUserList({
      emailAddress: [email],
      limit: 1
    })
    const clerkUser = clerkUsers.data[0]
    if(!clerkUser) {
      throw new UnauthorizedException('Invalid credentials')
    }

    const isPasswordMatch = await this.clerk.users.verifyPassword({
      userId: clerkUser.id,
      password
    })
    if(!isPasswordMatch.verified){
      throw new UnauthorizedException('Invalid credentials')
    }
    const session = await this.clerk.sessions.createSession({
      userId: clerkUser.id
    })

    const signInToken = await this.clerk.sessions.getToken(session.id)

    return {
      message: 'Login successful',
      data: {
        token: signInToken
      }
    }
  }

  async verifyAndBuildContext(token : string): Promise<UserContext> {
    try {
      const verified : any = await verifyToken(token, this.jwtVerifyOptions());
      //decoded payload
      const payload = verified?.payload ?? verified
      //clerk user id -> payload.sub
      const clerkUserId = payload?.sub ?? payload?.userId
      if(!clerkUserId) {
        throw new UnauthorizedException('Token is missing user id')
      }

      const role : 'user' | 'admin' = this.extractRole(payload)
      const emailFromToken = payload?.email ?? payload?.email_address ?? payload?.primaryEmailAddress ?? ""
      const nameFromToken = payload?.fullName ?? payload?.username ?? ""

      if(emailFromToken && nameFromToken){
        return {
          clerkUserId,
          email: emailFromToken, 
          name: nameFromToken,
          role
        }
      }
      const user = await this.clerk.users.getUser(clerkUserId)

      const primaryEmail = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)?.emailAddress ??
      user.emailAddresses[0]?.emailAddress ?? ''
      
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || 
      user.username || primaryEmail || clerkUserId
      const roleFromDB : 'user' | 'admin' = (user.publicMetadata as any)?.role === 'admin' ? 'admin' : role

      return {
        clerkUserId,
        email: emailFromToken || primaryEmail,
        name: nameFromToken || fullName,
        role: roleFromDB
      }
    } catch (error) {
      throw new UnauthorizedException('Invalid | expired token')
    }
  }


}