/**
 * Slim user projection returned inside POP version responses.
 * Exposes only display-safe fields — no PII like email, phone, address.
 */
export class PopUserDto {
  id: string;
  username: string;
  firstName: string;
  lastName: string;

  constructor(user: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
  }) {
    this.id = user.id;
    this.username = user.username;
    this.firstName = user.firstName;
    this.lastName = user.lastName;
  }
}
