import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
    catch(exception: HttpException, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const status = exception.getStatus();
        const message = exception.message;
        response.status(status).json({
            success: false,
            statusCode: status,
            message,
            errors: exception.getResponse(),
            timestamp: new Date().toISOString(),
            path: ctx.getRequest().url,
        });
    }
}