import { ExecutionContext, Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    // Allow OPTIONS requests (CORS preflight) to pass through
    if (request.method === "OPTIONS") {
      return true;
    }
    return super.canActivate(context);
  }
}
