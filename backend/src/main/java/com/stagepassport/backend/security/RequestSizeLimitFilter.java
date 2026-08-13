package com.stagepassport.backend.security;

import com.stagepassport.backend.config.RequestLimits;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestSizeLimitFilter extends OncePerRequestFilter {

    private final RequestLimits requestLimits;

    public RequestSizeLimitFilter(RequestLimits requestLimits) {
        this.requestLimits = requestLimits;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        long maxRequestBytes = requestLimits.maxRequestBytes();

        if (maxRequestBytes <= 0 || !canHaveRequestBody(request)) {
            filterChain.doFilter(request, response);
            return;
        }

        long contentLength = request.getContentLengthLong();

        if (contentLength > maxRequestBytes) {
            reject(response, maxRequestBytes);
            return;
        }

        try {
            filterChain.doFilter(
                    new LimitedBodyRequest(request, maxRequestBytes),
                    response
            );
        } catch (RequestBodyTooLargeException e) {
            if (!response.isCommitted()) {
                reject(response, maxRequestBytes);
                return;
            }

            throw e;
        }
    }

    private boolean canHaveRequestBody(HttpServletRequest request) {
        return switch (request.getMethod()) {
            case "POST", "PUT", "PATCH", "DELETE" -> true;
            default -> false;
        };
    }

    private void reject(HttpServletResponse response, long maxRequestBytes) throws IOException {
        response.sendError(
                HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE,
                "Request body exceeds " + maxRequestBytes + " bytes."
        );
    }

    private static class LimitedBodyRequest extends HttpServletRequestWrapper {
        private final long maxRequestBytes;

        LimitedBodyRequest(HttpServletRequest request, long maxRequestBytes) {
            super(request);
            this.maxRequestBytes = maxRequestBytes;
        }

        @Override
        public ServletInputStream getInputStream() throws IOException {
            return new LimitedServletInputStream(
                    super.getInputStream(),
                    maxRequestBytes
            );
        }
    }

    private static class LimitedServletInputStream extends ServletInputStream {
        private final ServletInputStream delegate;
        private final long maxRequestBytes;
        private long bytesRead;

        LimitedServletInputStream(ServletInputStream delegate, long maxRequestBytes) {
            this.delegate = delegate;
            this.maxRequestBytes = maxRequestBytes;
        }

        @Override
        public int read() throws IOException {
            int value = delegate.read();

            if (value != -1) {
                count(1);
            }

            return value;
        }

        @Override
        public int read(byte[] b, int off, int len) throws IOException {
            int count = delegate.read(b, off, len);

            if (count > 0) {
                count(count);
            }

            return count;
        }

        @Override
        public boolean isFinished() {
            return delegate.isFinished();
        }

        @Override
        public boolean isReady() {
            return delegate.isReady();
        }

        @Override
        public void setReadListener(ReadListener readListener) {
            delegate.setReadListener(readListener);
        }

        private void count(int count) throws IOException {
            bytesRead += count;

            if (bytesRead > maxRequestBytes) {
                throw new RequestBodyTooLargeException();
            }
        }
    }

    private static class RequestBodyTooLargeException extends IOException {
    }
}
