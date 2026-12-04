export class SignupDTO {
  readonly email: string;
  readonly password: string;
  readonly name?: string;
}

export class LoginDTO {
  readonly email: string;
  readonly password: string;
}
