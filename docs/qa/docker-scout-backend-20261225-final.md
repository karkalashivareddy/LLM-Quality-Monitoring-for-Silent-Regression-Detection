<h2>:mag: Vulnerabilities of <code>llmq-release-backend:codex-review-final-20261225</code></h2>

<details open="true"><summary>:package: Image Reference</strong> <code>llmq-release-backend:codex-review-final-20261225</code></summary>
<table>
<tr><td>digest</td><td><code>sha256:65161ed0246d112eb3f8a4c4c02f7e2060f15a31346193778a8f1e7ab1f6731e</code></td><tr><tr><td>vulnerabilities</td><td><img alt="critical: 7" src="https://img.shields.io/badge/critical-7-8b1924"/> <img alt="high: 4" src="https://img.shields.io/badge/high-4-e25d68"/> <img alt="medium: 0" src="https://img.shields.io/badge/medium-0-lightgrey"/> <img alt="low: 0" src="https://img.shields.io/badge/low-0-lightgrey"/> <!-- unspecified: 0 --></td></tr>
<tr><td>platform</td><td>linux/amd64</td></tr>
<tr><td>size</td><td>198 MB</td></tr>
<tr><td>packages</td><td>192</td></tr>
</table>
</details></table>
</details>

<table>
<tr><td valign="top">
<details><summary><img alt="critical: 3" src="https://img.shields.io/badge/C-3-8b1924"/> <img alt="high: 0" src="https://img.shields.io/badge/H-0-lightgrey"/> <img alt="medium: 0" src="https://img.shields.io/badge/M-0-lightgrey"/> <img alt="low: 0" src="https://img.shields.io/badge/L-0-lightgrey"/> <!-- unspecified: 0 --><strong>org.springframework/spring-webmvc</strong> <code>6.2.19</code> (maven)</summary>

<small><code>pkg:maven/org.springframework/spring-webmvc@6.2.19</code></small><br/>
<a href="https://scout.docker.com/v/CVE-2026-59313?s=github&n=spring-webmvc&ns=org.springframework&t=maven&vr=%3E%3D6.2.0%2C%3C%3D6.2.19"><img alt="critical 9.8: CVE--2026--59313" src="https://img.shields.io/badge/CVE--2026--59313-lightgrey?label=critical%209.8&labelColor=8b1924"/></a> <i>Improper Neutralization of CRLF Sequences ('CRLF Injection')</i>

<table>
<tr><td>Affected range</td><td><code>>=6.2.0<br/><=6.2.19</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>9.8</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.434%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>39th percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

Spring MVC applications using the functional web framework are vulnerable to stream corruption when using Server-Sent Events (SSE).
Spring Framework 7.0.0 - 7.0.8
Spring Framework 6.2.0 - 6.2.19
Spring Framework 6.1.0 - 6.1.28
Spring Framework 6.0.0 - 6.0.30
Spring Framework 5.3.0 - 5.3.49

</blockquote>
</details>

<a href="https://scout.docker.com/v/CVE-2026-47890?s=github&n=spring-webmvc&ns=org.springframework&t=maven&vr=%3E%3D6.2.0%2C%3C%3D6.2.19"><img alt="critical 9.8: CVE--2026--47890" src="https://img.shields.io/badge/CVE--2026--47890-lightgrey?label=critical%209.8&labelColor=8b1924"/></a> <i>Improper Neutralization of CRLF Sequences ('CRLF Injection')</i>

<table>
<tr><td>Affected range</td><td><code>>=6.2.0<br/><=6.2.19</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>9.8</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.484%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>43rd percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

Spring MVC and WebFlux applications are vulnerable to stream corruption when using Server-Sent Events (SSE) with view fragments.
Spring Framework 7.0.0 - 7.0.8
Spring Framework 6.2.0 - 6.2.19

</blockquote>
</details>

<a href="https://scout.docker.com/v/CVE-2026-47884?s=github&n=spring-webmvc&ns=org.springframework&t=maven&vr=%3E%3D6.2.0%2C%3C%3D6.2.19"><img alt="critical 9.8: CVE--2026--47884" src="https://img.shields.io/badge/CVE--2026--47884-lightgrey?label=critical%209.8&labelColor=8b1924"/></a> <i>Improper Limitation of a Pathname to a Restricted Directory ('Path Traversal')</i>

<table>
<tr><td>Affected range</td><td><code>>=6.2.0<br/><=6.2.19</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>9.8</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.552%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>48th percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

Use of XsltView in a Spring MVC application can result in SSRF and RCE attack if the application has an "/**" mapping that results in view rendering, and where the view name is not explicitly specified.
Spring Framework 7.0.0 - 7.0.8
Spring Framework 6.2.0 - 6.2.19
Spring Framework 6.1.0 - 6.1.28
Spring Framework 6.0.0 - 6.0.30
Spring Framework 5.3.0 - 5.3.49
Spring Framework 5.2.25.RELEASE and earlier

</blockquote>
</details>
</details></td></tr>

<tr><td valign="top">
<details><summary><img alt="critical: 2" src="https://img.shields.io/badge/C-2-8b1924"/> <img alt="high: 1" src="https://img.shields.io/badge/H-1-e25d68"/> <img alt="medium: 0" src="https://img.shields.io/badge/M-0-lightgrey"/> <img alt="low: 0" src="https://img.shields.io/badge/L-0-lightgrey"/> <!-- unspecified: 0 --><strong>org.springframework/spring-webflux</strong> <code>6.2.19</code> (maven)</summary>

<small><code>pkg:maven/org.springframework/spring-webflux@6.2.19</code></small><br/>
<a href="https://scout.docker.com/v/CVE-2026-47892?s=github&n=spring-webflux&ns=org.springframework&t=maven&vr=%3E%3D6.2.0%2C%3C%3D6.2.19"><img alt="critical 9.8: CVE--2026--47892" src="https://img.shields.io/badge/CVE--2026--47892-lightgrey?label=critical%209.8&labelColor=8b1924"/></a> <i>Incorrect Authorization</i>

<table>
<tr><td>Affected range</td><td><code>>=6.2.0<br/><=6.2.19</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>9.8</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.386%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>35th percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

A WebFlux application using functional endpoints and deployed with DispatcherServlet may be vulnerable to a header predicate bypass in a pre-flight request.
Spring Framework 7.0.0 - 7.0.8
Spring Framework 6.2.0 - 6.2.19
Spring Framework 6.1.0 - 6.1.28
Spring Framework 6.0.0 - 6.0.30
Spring Framework 5.3.0 - 5.3.49
Spring Framework 5.2.5.RELEASE - 5.2.25.RELEASE

</blockquote>
</details>

<a href="https://scout.docker.com/v/CVE-2026-47890?s=github&n=spring-webflux&ns=org.springframework&t=maven&vr=%3E%3D6.2.0%2C%3C%3D6.2.19"><img alt="critical 9.8: CVE--2026--47890" src="https://img.shields.io/badge/CVE--2026--47890-lightgrey?label=critical%209.8&labelColor=8b1924"/></a> <i>Improper Neutralization of CRLF Sequences ('CRLF Injection')</i>

<table>
<tr><td>Affected range</td><td><code>>=6.2.0<br/><=6.2.19</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>9.8</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.484%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>43rd percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

Spring MVC and WebFlux applications are vulnerable to stream corruption when using Server-Sent Events (SSE) with view fragments.
Spring Framework 7.0.0 - 7.0.8
Spring Framework 6.2.0 - 6.2.19

</blockquote>
</details>

<a href="https://scout.docker.com/v/CVE-2026-47893?s=github&n=spring-webflux&ns=org.springframework&t=maven&vr=%3E%3D6.2.0%2C%3C%3D6.2.19"><img alt="high 7.5: CVE--2026--47893" src="https://img.shields.io/badge/CVE--2026--47893-lightgrey?label=high%207.5&labelColor=e25d68"/></a> <i>Generation of Error Message Containing Sensitive Information</i>

<table>
<tr><td>Affected range</td><td><code>>=6.2.0<br/><=6.2.19</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>7.5</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.274%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>21st percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

A Spring WebFlux application that supports WebSocket connections may expose indirectly sensitive user information by including request headers in an exception reason.
Spring Framework 7.0.0 - 7.0.8
Spring Framework 6.2.0 - 6.2.19
Spring Framework 6.1.0 - 6.1.28
Spring Framework 6.0.0 - 6.0.30
Spring Framework 5.3.0 - 5.3.49
Spring Framework 5.2.25.RELEASE and earlier

</blockquote>
</details>
</details></td></tr>

<tr><td valign="top">
<details><summary><img alt="critical: 1" src="https://img.shields.io/badge/C-1-8b1924"/> <img alt="high: 0" src="https://img.shields.io/badge/H-0-lightgrey"/> <img alt="medium: 0" src="https://img.shields.io/badge/M-0-lightgrey"/> <img alt="low: 0" src="https://img.shields.io/badge/L-0-lightgrey"/> <!-- unspecified: 0 --><strong>org.springframework.boot/spring-boot-autoconfigure</strong> <code>3.5.16</code> (maven)</summary>

<small><code>pkg:maven/org.springframework.boot/spring-boot-autoconfigure@3.5.16</code></small><br/>
<a href="https://scout.docker.com/v/CVE-2026-59414?s=github&n=spring-boot-autoconfigure&ns=org.springframework.boot&t=maven&vr=%3E%3D3.5.0%2C%3C%3D3.5.16"><img alt="critical 9.1: CVE--2026--59414" src="https://img.shields.io/badge/CVE--2026--59414-lightgrey?label=critical%209.1&labelColor=8b1924"/></a> <i>Improper Limitation of a Pathname to a Restricted Directory ('Path Traversal')</i>

<table>
<tr><td>Affected range</td><td><code>>=3.5.0<br/><=3.5.16</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>9.1</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.764%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>57th percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

Request matchers created by EndpointRequest and PathRequest may not correctly handle paths with trailing slashes.
This may prevent security matching rules from having the intended effect and leave a path unintentionally unsecured.

</blockquote>
</details>
</details></td></tr>

<tr><td valign="top">
<details><summary><img alt="critical: 1" src="https://img.shields.io/badge/C-1-8b1924"/> <img alt="high: 0" src="https://img.shields.io/badge/H-0-lightgrey"/> <img alt="medium: 0" src="https://img.shields.io/badge/M-0-lightgrey"/> <img alt="low: 0" src="https://img.shields.io/badge/L-0-lightgrey"/> <!-- unspecified: 0 --><strong>org.springframework.boot/spring-boot-actuator-autoconfigure</strong> <code>3.5.16</code> (maven)</summary>

<small><code>pkg:maven/org.springframework.boot/spring-boot-actuator-autoconfigure@3.5.16</code></small><br/>
<a href="https://scout.docker.com/v/CVE-2026-59414?s=github&n=spring-boot-actuator-autoconfigure&ns=org.springframework.boot&t=maven&vr=%3E%3D3.5.0%2C%3C%3D3.5.16"><img alt="critical 9.1: CVE--2026--59414" src="https://img.shields.io/badge/CVE--2026--59414-lightgrey?label=critical%209.1&labelColor=8b1924"/></a> <i>Improper Limitation of a Pathname to a Restricted Directory ('Path Traversal')</i>

<table>
<tr><td>Affected range</td><td><code>>=3.5.0<br/><=3.5.16</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>9.1</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.764%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>57th percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

Request matchers created by EndpointRequest and PathRequest may not correctly handle paths with trailing slashes.
This may prevent security matching rules from having the intended effect and leave a path unintentionally unsecured.

</blockquote>
</details>
</details></td></tr>

<tr><td valign="top">
<details><summary><img alt="critical: 0" src="https://img.shields.io/badge/C-0-lightgrey"/> <img alt="high: 1" src="https://img.shields.io/badge/H-1-e25d68"/> <img alt="medium: 0" src="https://img.shields.io/badge/M-0-lightgrey"/> <img alt="low: 0" src="https://img.shields.io/badge/L-0-lightgrey"/> <!-- unspecified: 0 --><strong>org.springframework/spring-web</strong> <code>6.2.19</code> (maven)</summary>

<small><code>pkg:maven/org.springframework/spring-web@6.2.19</code></small><br/>
<a href="https://scout.docker.com/v/CVE-2026-47889?s=github&n=spring-web&ns=org.springframework&t=maven&vr=%3E%3D6.2.0%2C%3C%3D6.2.19"><img alt="high 7.5: CVE--2026--47889" src="https://img.shields.io/badge/CVE--2026--47889-lightgrey?label=high%207.5&labelColor=e25d68"/></a> <i>Sensitive Cookie with Improper SameSite Attribute</i>

<table>
<tr><td>Affected range</td><td><code>>=6.2.0<br/><=6.2.19</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>7.5</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.253%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>17th percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

A WebFlux application running on the Jetty 12 Core reactive adapter serializes response cookies without the sameSite attribute.
Spring Framework 7.0.0 - 7.0.8
Spring Framework 6.2.0 - 6.2.19

</blockquote>
</details>
</details></td></tr>

<tr><td valign="top">
<details><summary><img alt="critical: 0" src="https://img.shields.io/badge/C-0-lightgrey"/> <img alt="high: 1" src="https://img.shields.io/badge/H-1-e25d68"/> <img alt="medium: 0" src="https://img.shields.io/badge/M-0-lightgrey"/> <img alt="low: 0" src="https://img.shields.io/badge/L-0-lightgrey"/> <!-- unspecified: 0 --><strong>org.springframework/spring-beans</strong> <code>6.2.19</code> (maven)</summary>

<small><code>pkg:maven/org.springframework/spring-beans@6.2.19</code></small><br/>
<a href="https://scout.docker.com/v/CVE-2026-59282?s=github&n=spring-beans&ns=org.springframework&t=maven&vr=%3E%3D6.2.0%2C%3C%3D6.2.19"><img alt="high 7.5: CVE--2026--59282" src="https://img.shields.io/badge/CVE--2026--59282-lightgrey?label=high%207.5&labelColor=e25d68"/></a> <i>Uncontrolled Resource Consumption</i>

<table>
<tr><td>Affected range</td><td><code>>=6.2.0<br/><=6.2.19</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>7.5</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.324%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>27th percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

Spring Framework applications that use Spring's data binding infrastructure to apply user-supplied property paths onto a target object may be vulnerable to a Denial of Service (DoS) attack.
Spring Framework 7.0.0 - 7.0.8
Spring Framework 6.2.0 - 6.2.19
Spring Framework 6.1.0 - 6.1.28
Spring Framework 6.0.0 - 6.0.30
Spring Framework 5.3.0 - 5.3.49
Spring Framework 5.2.25.RELEASE and earlier

</blockquote>
</details>
</details></td></tr>

<tr><td valign="top">
<details><summary><img alt="critical: 0" src="https://img.shields.io/badge/C-0-lightgrey"/> <img alt="high: 1" src="https://img.shields.io/badge/H-1-e25d68"/> <img alt="medium: 0" src="https://img.shields.io/badge/M-0-lightgrey"/> <img alt="low: 0" src="https://img.shields.io/badge/L-0-lightgrey"/> <!-- unspecified: 0 --><strong>io.jsonwebtoken/jjwt-impl</strong> <code>0.12.7</code> (maven)</summary>

<small><code>pkg:maven/io.jsonwebtoken/jjwt-impl@0.12.7</code></small><br/>
<a href="https://scout.docker.com/v/CVE-2026-142242?s=github&n=jjwt-impl&ns=io.jsonwebtoken&t=maven&vr=%3C%3D0.13.0"><img alt="high 8.2: CVE--2026--142242" src="https://img.shields.io/badge/CVE--2026--142242-lightgrey?label=high%208.2&labelColor=e25d68"/></a> <i>Improper Handling of Highly Compressed Data (Data Amplification)</i>

<table>
<tr><td>Affected range</td><td><code><=0.13.0</code></td></tr>
<tr><td>Fixed version</td><td><strong>Not Fixed</strong></td></tr>
<tr><td>CVSS Score</td><td><code>8.2</code></td></tr>
<tr><td>CVSS Vector</td><td><code>CVSS:4.0/AV:N/AC:H/AT:P/PR:N/UI:N/VC:N/VI:N/VA:H/SC:N/SI:N/SA:N</code></td></tr>
<tr><td>EPSS Score</td><td><code>0.887%</code></td></tr>
<tr><td>EPSS Percentile</td><td><code>61st percentile</code></td></tr>
</table>

<details><summary>Description</summary>
<blockquote>

JJWT through 0.13.0 contains an unbounded decompression vulnerability in DefaultJwtParser that allows unauthenticated remote attackers to exhaust memory by submitting highly compressible JWEs. Attackers who know the recipient's public key can craft small DEF or GZIP compressed JWEs using RSA-OAEP, RSA1_5 or ECDH-ES that inflate to hundreds of megabytes, causing OutOfMemoryError and denial of service.

</blockquote>
</details>
</details></td></tr>
</table>

