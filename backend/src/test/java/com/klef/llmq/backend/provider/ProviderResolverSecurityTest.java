package com.klef.llmq.backend.provider;

import static org.assertj.core.api.Assertions.assertThat;
import com.klef.llmq.backend.crypto.SSRFGuard;
import io.netty.util.concurrent.DefaultEventExecutorGroup;
import java.net.InetSocketAddress;
import java.time.Duration;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;

class ProviderResolverSecurityTest {
    @Test void rejectsAPrivateAddressFromTheConnectionTimeResolver() throws Exception {
        try (DefaultEventExecutorGroup events = new DefaultEventExecutorGroup(1)) {
            var resolver = new OpenAICompatibleProvider.ValidatedAddressResolverGroup(new SSRFGuard())
                .createResolver(events.next());
            try {
                var resolution = resolver.resolve(InetSocketAddress.createUnresolved("127.0.0.1", 443));
                assertThat(resolution.await(Duration.ofSeconds(3).toMillis(), TimeUnit.MILLISECONDS)).isTrue();
                assertThat(resolution.isSuccess()).isFalse();
                assertThat(resolution.cause()).isInstanceOf(SSRFGuard.SSRFException.class);
            } finally {
                resolver.close();
            }
        }
    }
}
