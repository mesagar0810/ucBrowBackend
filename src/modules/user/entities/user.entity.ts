import {
  Entity,
  Property,
  Enum,
  Index,
  ManyToMany,
  Collection,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { UserRepository } from '../repositories/user.repository';
import { Role } from '../../role/entities/role.entity';

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
}

@Entity({ tableName: 'users', repository: () => UserRepository })
export class User extends BaseEntity {
  @Property({ length: 50, unique: true, fieldName: 'username' })
  @Index()
  username: string;

  @Property({ length: 100, fieldName: 'first_name' })
  firstName: string;

  @Property({ length: 100, fieldName: 'last_name' })
  lastName: string;

  @Property({ length: 255, unique: true, nullable: true, fieldName: 'email' })
  @Index()
  email?: string;

  @Property({ length: 20, nullable: true, fieldName: 'contact_no' })
  contactNo?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'address' })
  address?: string;

  @Property({ length: 500, nullable: true, fieldName: 'profile_image_url' })
  profileImageUrl?: string;

  @Property({ hidden: true, length: 255, fieldName: 'password' })
  password: string;

  @Enum(() => UserStatus)
  status: UserStatus = UserStatus.ACTIVE;

  @ManyToMany(() => Role, (role) => role.users, { owner: true })
  roles = new Collection<Role>(this);

  @Property({ nullable: true, fieldName: 'last_login_at' })
  lastLoginAt?: Date;

  @Property({ default: false, fieldName: 'is_email_verified' })
  isEmailVerified: boolean = false;

  @Property({ nullable: true, fieldName: 'email_verified_at' })
  emailVerifiedAt?: Date;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'preferences' })
  preferences?: Record<string, any> | null;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'localization' })
  localization?: Record<string, any>;

  constructor(
    username: string,
    email: string | undefined,
    firstName: string,
    lastName: string,
    password: string,
  ) {
    super();
    this.username = username;
    this.email = email;
    this.firstName = firstName;
    this.lastName = lastName;
    this.password = password;
  }

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}
