import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";
import crypto from 'crypto'

export type UserDocument = HydratedDocument<User>

@Schema({timestamps: true})
export class User{
  @Prop({required: true, unique: true, index: true})
  clerkUserId!: string

  @Prop({required: true, unique: true})
  email!: string

  @Prop({required: true})
  password: string

  @Prop({required: true})
  name!: string

  @Prop({required: true,
    enum: ['user', 'admin'],
    default: 'user'
  })
  role!: 'user' | 'admin'

  @Prop({required: true})
  lastSeenAt!: Date
}

export const UserSchema = SchemaFactory.createForClass(User)
                          .pre('save', function(next){
                            if(!this.isModified('password')){
                              return next()
                            }
                            this.password = crypto.createHash('sha256').update(this.password).digest('hex')
                          })