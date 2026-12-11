package com.klef.llmq.backend.crypto;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class SSRFGuardTest {
    private final SSRFGuard guard = new SSRFGuard();

    @Test
    void rejectsLoopbackPrivateAndReservedIpv4Targets() {
        for (String address : new String[] { "127.0.0.1", "10.0.0.4", "100.64.0.8", "198.18.0.1", "224.0.0.1" }) {
            assertThatThrownBy(() -> guard.validateUrl("https://" + address + "/v1", false))
                    .as("reject %s", address)
                    .isInstanceOf(SSRFGuard.SSRFException.class);
        }
    }

    @Test
    void rejectsMetadataAndIpv6LoopbackTargets() {
        assertThatThrownBy(() -> guard.validateUrl("https://169.254.169.254/latest/meta-data", false))
                .isInstanceOf(SSRFGuard.SSRFException.class);
        assertThatThrownBy(() -> guard.validateUrl("https://[::1]/v1", false))
                .isInstanceOf(SSRFGuard.SSRFException.class);
    }

    @Test
    void rejectsSpecialUseIpv4AndIpv6Ranges() {
        for (String address : new String[] {
                "0.1.2.3", "172.31.255.254", "192.168.1.1", "169.254.2.3",
                "192.0.0.8", "192.0.2.10", "198.51.100.20", "203.0.113.30",
                "240.1.2.3", "[fc00::1]", "[fe80::1]", "[2001:db8::1]"
        }) {
            assertThatThrownBy(() -> guard.validateUrl("https://" + address + "/v1", false))
                    .as("reject special-use address %s", address)
                    .isInstanceOf(SSRFGuard.SSRFException.class);
        }
    }

    @Test
    void rejectsIpv4MappedIpv6Loopback() {
        assertThatThrownBy(() -> guard.validateUrl("https://[::ffff:127.0.0.1]/v1", false))
                .isInstanceOf(SSRFGuard.SSRFException.class);
    }

    @Test
    void rejectsNonHttpsAndCredentialBearingUrls() {
        assertThatThrownBy(() -> guard.validateUrl("http://example.com/v1", false))
                .isInstanceOf(SSRFGuard.SSRFException.class);
        assertThatThrownBy(() -> guard.validateUrl("https://user:secret@example.com/v1", false))
                .isInstanceOf(SSRFGuard.SSRFException.class);
    }
}
