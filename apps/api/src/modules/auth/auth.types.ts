
export interface User {
  id: string;
  email: string;
}

export interface UserWithPassword extends User {
  password_hash: string;
}

export interface CreateUserInput {
  email: string;
  password: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}
