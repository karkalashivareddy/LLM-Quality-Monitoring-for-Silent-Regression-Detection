package com.klef.llmq.backend.crypto;

import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Arrays;
import java.util.List;

@Component
public class SSRFGuard {
    private static final List<String> BLOCKED_CIDRS = Arrays.asList(
            "127.0.0.0/8",      // Loopback
            "10.0.0.0/8",       // Private Class A
            "172.16.0.0/12",    // Private Class B
            "192.168.0.0/16",   // Private Class C
            "169.254.0.0/16",   // Link-local
            "::1/128",          // IPv6 loopback
            "fc00::/7",         // IPv6 unique local
            "fe80::/10"         // IPv6 link-local
    );

    private static final List<String> METADATA_HOSTS = Arrays.asList(
            "169.254.169.254",  // AWS metadata
            "metadata.google.internal",
            "metadata.azure.com"
    );

    public void validateUrl(String url, boolean allowLocal) {
        if (url == null || url.isBlank()) {
            throw new SSRFException("URL cannot be empty");
        }
        URI uri;
        try {
            uri = new URI(url);
        } catch (Exception e) {
            throw new SSRFException("Invalid URL format: " + e.getMessage());
        }

        String scheme = uri.getScheme();
        if (!"https".equalsIgnoreCase(scheme) && !("http".equalsIgnoreCase(scheme) && allowLocal)) {
            throw new SSRFException("Only HTTPS URLs allowed (HTTP only for local profile)");
        }

        String host = uri.getHost();
        if (host == null) {
            throw new SSRFException("URL must have a host");
        }

        // Block metadata hosts
        for (String metadataHost : METADATA_HOSTS) {
            if (metadataHost.equalsIgnoreCase(host)) {
                throw new SSRFException("Access to metadata services blocked");
            }
        }

        // Resolve IP and check against blocked CIDRs
        try {
            InetAddress[] addresses = InetAddress.getAllByName(host);
            for (InetAddress addr : addresses) {
                if (isBlocked(addr)) {
                    throw new SSRFException("Access to private/reserved IP ranges blocked");
                }
            }
        } catch (UnknownHostException e) {
            throw new SSRFException("Cannot resolve host: " + host);
        }
    }

    private boolean isBlocked(InetAddress address) {
        byte[] ip = address.getAddress();
        if (ip.length == 4) {
            // IPv4
            int ipInt = ((ip[0] & 0xFF) << 24) | ((ip[1] & 0xFF) << 16) | ((ip[2] & 0xFF) << 8) | (ip[3] & 0xFF);
            return isInCidrs(ipInt, 32);
        } else if (ip.length == 16) {
            // IPv6 - simplified check for common ranges
            return isIPv6Blocked(address);
        }
        return false;
    }

    private boolean isInCidrs(int ipInt, int bits) {
        for (String cidr : BLOCKED_CIDRS) {
            if (cidr.contains("/")) {
                String[] parts = cidr.split("/");
                String cidrIp = parts[0];
                int prefix = Integer.parseInt(parts[1]);
                if (cidrIp.contains(":")) continue; // Skip IPv6
                int cidrIpInt = ipToInt(cidrIp);
                int mask = prefix == 32 ? -1 : (-1 << (32 - prefix));
                if ((ipInt & mask) == (cidrIpInt & mask)) {
                    return true;
                }
            }
        }
        return false;
    }

    private int ipToInt(String ip) {
        String[] octets = ip.split("\\.");
        return ((Integer.parseInt(octets[0]) & 0xFF) << 24) |
                ((Integer.parseInt(octets[1]) & 0xFF) << 16) |
                ((Integer.parseInt(octets[2]) & 0xFF) << 8) |
                (Integer.parseInt(octets[3]) & 0xFF);
    }

    private boolean isIPv6Blocked(InetAddress address) {
        // Check for IPv6 loopback (::1)
        if (address.isLoopbackAddress()) return true;
        // Check for link-local (fe80::/10)
        byte[] ip = address.getAddress();
        if (ip.length == 16) {
            // fe80::/10 = 1111111010xxxxxxxx
            if ((ip[0] & 0xFF) == 0xFE && (ip[1] & 0xC0) == 0x80) return true;
            // fc00::/7 = 1111110xxxxxxxxxxx
            if ((ip[0] & 0xFE) == 0xFC) return true;
        }
        return false;
    }

    public static class SSRFException extends RuntimeException {
        public SSRFException(String message) { super(message); }
    }
}