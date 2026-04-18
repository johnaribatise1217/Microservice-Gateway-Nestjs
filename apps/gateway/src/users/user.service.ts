import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { User, UserDocument } from "./schema/user.schema";
import { Model } from "mongoose";

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private readonly user: Model<UserDocument>
  ){}

  async upsertAuthUser(
    input: {
      clerkUserId: string
      email: string
      name: string
    }
  ) {
    const now = new Date()
    return this.user.findOneAndUpdate(
      {
        clerkUserId: input.clerkUserId
      },
      {
        $set: {
          email: input.email,
          name: input.name,
          lastSeenAt: now
        },
        $setOnInsert: {
          role: 'user'
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true
      }
    )
  }

  async findByClerkUserId(clerkUserId: string){
    return this.user.findOne({clerkUserId})
  }
}