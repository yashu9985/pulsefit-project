# Java Runtime Upgrade Plan and Evidence

## Target

Java 25 (LTS), selected as the latest LTS release evidenced on 2026-10-30. This changes the Java compilation/runtime target for all six Spring Boot services; it does not change framework, library, or Maven wrapper versions.

## Evidence

- Oracle Java SE Support Roadmap identifies Java SE 25 as LTS and lists Java 26 and 27 as non-LTS. Its roadmap dates Java 29 as the next planned LTS in September 2027, after this upgrade's as-of date: <https://www.oracle.com/java/technologies/java-se-support-roadmap.html>
- OpenJDK's JDK 25 project page records general availability on 2025-09-16 and describes JDK 25 as a long-term-support release from most vendors: <https://openjdk.org/projects/jdk/25/>
- Eclipse Adoptium's release/support schedule identifies Java 25 as LTS and its October 2026 update track: <https://adoptium.net/support/>
- Local runtime used for verification: Eclipse Temurin `25.0.4.1+1-LTS`.

## Scope and plan

All six standalone Maven service projects pin `<java.version>17</java.version>` in their `pom.xml`. The implementation changes only those six properties to `25`; their Maven Wrapper distribution remains Maven 3.9.16. A scan found no Java-version pins in the service documentation, CI/CD files, containers, scripts, or other build configuration.

1. Establish the baseline with each service's Maven Wrapper and its existing Java target.
2. Set each service's Spring Boot `java.version` property to 25.
3. Run a clean test build for each service on JDK 25 and confirm the resulting Maven compiler release is 25.

## Baseline and validation

- Baseline: all six services passed `mvnw.cmd clean test -q` before changing the POM properties, using the locally available Temurin JDK 25. The previous POM target remained 17 for this baseline run; this confirms the old compiler target on the available JDK, not execution on a JDK 17 installation.
- Post-change compilation: `mvnw.cmd clean test-compile -q` passed in all six service directories.
- Post-change tests: `mvnw.cmd clean test -q` passed in all six service directories; 11 tests total, 0 failures, 0 errors, 0 skipped.
- Bytecode check: `javap -verbose` reported class-file major version 69 in each service, confirming Java 25 bytecode.
- The project-wide stale-pin scan found no remaining Java 17 runtime/build/container/CI/script/documentation pins; the only Java 17 string is the historical baseline description above.

## Operational note

The automated upgrade-session, version-control, and Java build helper services were unavailable during this run. Consequently, no session-specific plan/progress artifacts, managed branch, or tool-managed commit were created. The project includes a `.git` directory, but no direct Git commands were used. Changes remain in the working tree for review.

The dependency vulnerability validation helper was also unavailable, so no CVE scan result is claimed. No dependencies were changed as part of this runtime-only upgrade.
