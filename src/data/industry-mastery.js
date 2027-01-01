// Structured Beginner -> Industry Mastery curriculum extensions for all 10 tracks.
// Kept pure and decoupled from existing lesson IDs so core course progress and tests remain intact.

import { osIndustry } from "../courses/os/industry.js";
export const TRACK_ORDER = [
  "c",
  "python",
  "java",
  "git",
  "arduino",
  "esp32",
  "pico",
  "stm32",
  "rpi",
  "os",
];

export const industryTracks = {
  os: osIndustry,
  c: {
    id: "c",
    title: "C Programming",
    subtitle: "From variables & pointers to memory-safe systems engineering",
    coreSummary: "157 core lessons · 6 stages",
    tiers: [
      { level: "Beginner", scope: "Syntax, loops, functions, arrays & strings" },
      { level: "Intermediate", scope: "Pointers, dynamic memory, structs & file I/O" },
      { level: "Advanced", scope: "Linked lists, bitwise ops, sockets & POSIX" },
      { level: "Industry Capstone", scope: "CMake, sanitizers, lock-free buffers & MISRA-C" },
    ],
    standards: ["ISO C17 / C23", "MISRA-C:2023", "CMake 3.25+", "ASan / UBSan", "Unity Test", "POSIX.1-2017"],
    labs: [
      {
        id: "c-ringbuf",
        title: "Lock-Free SPSC Ring Buffer",
        level: "Industry Systems",
        language: "c",
        goal: "Pass bytes safely between an interrupt producer and main-loop consumer with zero mutexes and predictable O(1) latency.",
        architecture: "Power-of-two capacity replaces modulo with bitmasking (& mask). Separate cache-friendly head/tail atomics with acquire/release ordering prevent torn reads on ARM and x86.",
        code: `#include <stdatomic.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#define RB_CAP 256u /* Must be power of two */
#define RB_MASK (RB_CAP - 1u)

typedef struct {
  uint8_t buf[RB_CAP];
  _Atomic size_t head;
  _Atomic size_t tail;
} spsc_rb_t;

bool rb_push(spsc_rb_t *rb, uint8_t byte) {
  size_t head = atomic_load_explicit(&rb->head, memory_order_relaxed);
  size_t tail = atomic_load_explicit(&rb->tail, memory_order_acquire);
  if (((head + 1u) & RB_MASK) == tail) return false; /* Full */
  rb->buf[head] = byte;
  atomic_store_explicit(&rb->head, (head + 1u) & RB_MASK, memory_order_release);
  return true;
}

bool rb_pop(spsc_rb_t *rb, uint8_t *out) {
  size_t tail = atomic_load_explicit(&rb->tail, memory_order_relaxed);
  size_t head = atomic_load_explicit(&rb->head, memory_order_acquire);
  if (tail == head) return false; /* Empty */
  *out = rb->buf[tail];
  atomic_store_explicit(&rb->tail, (tail + 1u) & RB_MASK, memory_order_release);
  return true;
}`,
        checklist: [
          "Compile with -std=c17 -Wall -Wextra -Werror -Wpedantic -Wconversion",
          "Run unit tests under -fsanitize=address,undefined,thread",
          "Verify wraparound boundary when head == RB_CAP - 1",
          "Document single-producer, single-consumer invariant in the header",
        ],
      },
      {
        id: "c-tcp",
        title: "Non-Blocking POSIX TCP Echo Server",
        level: "Advanced Networking",
        language: "c",
        goal: "Handle partial writes, SIGPIPE safety, and graceful shutdown using standard POSIX sockets and poll().",
        architecture: "Use SO_REUSEADDR for fast restarts, set O_NONBLOCK, multiplex sockets with poll() instead of one thread per client, and loop until every byte is sent.",
        code: `#include <errno.h>
#include <netinet/in.h>
#include <poll.h>
#include <stdio.h>
#include <sys/socket.h>
#include <unistd.h>

int listen_tcp(uint16_t port) {
  int fd = socket(AF_INET, SOCK_STREAM, 0);
  if (fd < 0) return -1;
  int opt = 1;
  setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));
  struct sockaddr_in addr = {
    .sin_family = AF_INET,
    .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
    .sin_port = htons(port),
  };
  if (bind(fd, (struct sockaddr *)&addr, sizeof(addr)) < 0 || listen(fd, 32) < 0) {
    close(fd);
    return -1;
  }
  return fd;
}

ssize_t send_all(int fd, const void *buf, size_t len) {
  size_t sent = 0;
  while (sent < len) {
    ssize_t n = send(fd, (const char *)buf + sent, len - sent, MSG_NOSIGNAL);
    if (n < 0) {
      if (errno == EINTR) continue;
      return -1;
    }
    sent += (size_t)n;
  }
  return (ssize_t)sent;
}`,
        checklist: [
          "Handle short reads and partial writes explicitly in loops",
          "Check every syscall return value and errno",
          "Use MSG_NOSIGNAL so disconnected peers never kill the server",
          "Close all accepted file descriptors on exit and validate with valgrind",
        ],
      },
      {
        id: "c-cmake",
        title: "Production CMake, Sanitizers & Memory Map",
        level: "Industry Tooling",
        language: "cmake",
        goal: "Replace ad-hoc gcc commands with reproducible builds, strict warnings, static analysis, and ELF section inspection.",
        architecture: "Generate compile_commands.json for clang-tidy and IDE indexing. Inspect .text, .data, and .bss sizes using size/objdump to catch RAM bloat before deployment.",
        code: `cmake_minimum_required(VERSION 3.25)
project(telemetry_core LANGUAGES C)

set(CMAKE_C_STANDARD 17)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

add_library(ringbuf src/ringbuf.c)
target_include_directories(ringbuf PUBLIC include)
target_compile_options(ringbuf PRIVATE
  -Wall -Wextra -Werror -Wshadow -Wconversion -Wundef
  $<$<CONFIG:Debug>:-fsanitize=address,undefined -fno-omit-frame-pointer>
)
target_link_options(ringbuf PUBLIC
  $<$<CONFIG:Debug>:-fsanitize=address,undefined>
)

enable_testing()
add_executable(test_ringbuf tests/test_ringbuf.c)
target_link_libraries(test_ringbuf PRIVATE ringbuf)
add_test(NAME ringbuf_unit COMMAND test_ringbuf)`,
        checklist: [
          "Inspect symbol sizes with: size -A build/telemetry_core",
          "Run clang-tidy against compile_commands.json in CI",
          "Separate hardware-independent core logic for host-side unit testing",
          "Freeze toolchain versions in Docker or Nix for reproducible releases",
        ],
      },
    ],
    capstone: "Build a static-allocation CLI packet parser + TCP telemetry collector in C17 with CMake, ASan/UBSan CI checks, and zero dynamic allocations after startup.",
  },

  python: {
    id: "python",
    title: "Python",
    subtitle: "From fundamentals to typed, async, production-deployed services",
    coreSummary: "77 core lessons · 7 stages",
    tiers: [
      { level: "Beginner", scope: "Types, control flow, functions & data structures" },
      { level: "Intermediate", scope: "OOP, files, exceptions & modules" },
      { level: "Advanced", scope: "Concurrency, PyQt5 GUI apps & testing" },
      { level: "Industry Capstone", scope: "asyncio, FastAPI, Pydantic, pytest & Docker" },
    ],
    standards: ["Python 3.12+", "PEP 484 Typing", "Pydantic v2", "FastAPI", "pytest", "ruff / mypy"],
    labs: [
      {
        id: "py-asyncio",
        title: "Structured Concurrency with asyncio.TaskGroup",
        level: "Advanced Concurrency",
        language: "python",
        goal: "Poll multiple networked sensors or APIs concurrently with bounded concurrency, timeouts, and clean cancellation.",
        architecture: "Use asyncio.Semaphore to avoid exhausting upstream pools, and asyncio.TaskGroup (Python 3.11+) so sibling tasks cancel automatically on failure.",
        code: `from __future__ import annotations
import asyncio
from dataclasses import dataclass

@dataclass(frozen=True, slots=True)
class Reading:
    device_id: str
    temp_c: float

async def fetch_one(device_id: str, sem: asyncio.Semaphore) -> Reading:
    async with sem:
        async with asyncio.timeout(2.0):
            await asyncio.sleep(0.05)  # Replace with httpx/aiohttp call
            return Reading(device_id=device_id, temp_c=24.5)

async def collect_batch(ids: list[str], limit: int = 8) -> list[Reading]:
    sem = asyncio.Semaphore(limit)
    results: list[Reading] = []

    async def worker(dev_id: str) -> None:
        results.append(await fetch_one(dev_id, sem))

    async with asyncio.TaskGroup() as tg:
        for dev_id in ids:
            tg.create_task(worker(dev_id))
    return results`,
        checklist: [
          "Avoid blocking I/O (requests, time.sleep) inside async def",
          "Always bound fan-out with asyncio.Semaphore",
          "Apply explicit asyncio.timeout() around every external call",
          "Type-check cleanly with mypy --strict",
        ],
      },
      {
        id: "py-fastapi",
        title: "Typed FastAPI Telemetry Service + Pydantic v2",
        level: "Industry Backend",
        language: "python",
        goal: "Expose validated REST endpoints with structured error handling, OpenAPI schemas, and health probes.",
        architecture: "Validate inputs at the API boundary with Pydantic models, keep domain logic pure and testable, and run behind Uvicorn/Gunicorn in a multi-stage container.",
        code: `from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Device Telemetry API", version="1.0.0")

class TelemetryIn(BaseModel):
    device_id: str = Field(min_length=3, max_length=32, pattern=r"^[a-z0-9-]+$")
    temp_c: float = Field(ge=-40.0, le=125.0)
    humidity_pct: float = Field(ge=0.0, le=100.0)

class TelemetryOut(TelemetryIn):
    received_at: datetime

@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}

@app.post("/v1/telemetry", response_model=TelemetryOut, status_code=201)
def ingest(payload: TelemetryIn) -> TelemetryOut:
    if payload.device_id == "blocked-node":
        raise HTTPException(status_code=403, detail="Device revoked")
    return TelemetryOut(
        **payload.model_dump(),
        received_at=datetime.now(timezone.utc),
    )`,
        checklist: [
          "Validate all numeric ranges and string formats at the boundary",
          "Write pytest tests using FastAPI TestClient for 201 and 422 paths",
          "Use structured JSON logging with correlation/request IDs",
          "Package dependencies in pyproject.toml with locked versions",
        ],
      },
      {
        id: "py-pytest",
        title: "Parametrized pytest & Profiling",
        level: "Industry Quality",
        language: "python",
        goal: "Catch edge-case regressions quickly and measure CPU bottlenecks before optimizing.",
        architecture: "Use @pytest.mark.parametrize for boundary matrices and cProfile/pstats for evidence-based performance tuning.",
        code: `import pytest

def clamp_adc(raw: int, bits: int = 12) -> int:
    max_val = (1 << bits) - 1
    if bits <= 0:
        raise ValueError("bits must be positive")
    return max(0, min(max_val, raw))

@pytest.mark.parametrize(
    ("raw", "bits", "expected"),
    [(-10, 12, 0), (0, 12, 0), (2048, 12, 2048), (5000, 12, 4095), (1024, 10, 1023)],
)
def test_clamp_adc(raw: int, bits: int, expected: int) -> None:
    assert clamp_adc(raw, bits) == expected

def test_clamp_adc_invalid_bits() -> None:
    with pytest.raises(ValueError, match="positive"):
        clamp_adc(100, bits=0)`,
        checklist: [
          "Run ruff check . && mypy src && pytest -q in CI",
          "Keep tests deterministic with zero network or clock flakiness",
          "Profile hot loops via python -m cProfile -s cumtime app.py",
          "Prefer non-root slim Docker images for production deploys",
        ],
      },
    ],
    capstone: "Ship a containerized FastAPI + async ingestion worker with strict Pydantic validation, pytest coverage, structured logs, and a live /healthz probe.",
  },

  java: {
    id: "java",
    title: "Java",
    subtitle: "From core OOP to modern Java 21 concurrency & production services",
    coreSummary: "71 core lessons · 6 stages",
    tiers: [
      { level: "Beginner", scope: "Syntax, conditionals, loops & methods" },
      { level: "Intermediate", scope: "Classes, inheritance, interfaces & exceptions" },
      { level: "Advanced", scope: "Collections, generics, streams & threads" },
      { level: "Industry Capstone", scope: "Java 21 records, virtual threads, JUnit 5 & JVM tuning" },
    ],
    standards: ["Java 21 LTS", "Project Loom", "JUnit 5 / Mockito", "Spring Boot 3", "Maven / Gradle", "OpenTelemetry"],
    labs: [
      {
        id: "java-algebraic",
        title: "Records, Sealed Types & Pattern Matching",
        level: "Modern Java 21",
        language: "java",
        goal: "Model domain states exhaustively so the compiler catches unhandled cases before runtime.",
        architecture: "Sealed interfaces + immutable records replace error-prone null checks and bloated inheritance hierarchies with compiler-verified switch expressions.",
        code: `public sealed interface CommandResult
    permits CommandResult.Ok, CommandResult.Retry, CommandResult.Fatal {

  record Ok(String deviceId, int ackSeq) implements CommandResult {}
  record Retry(int afterMs, String reason) implements CommandResult {}
  record Fatal(int code, String message) implements CommandResult {}
}

public static String formatOutcome(CommandResult result) {
  return switch (result) {
    case CommandResult.Ok(var id, var seq) ->
        "ACK from " + id + " seq=" + seq;
    case CommandResult.Retry(var ms, var why) ->
        "Retry in " + ms + "ms (" + why + ")";
    case CommandResult.Fatal(var code, var msg) ->
        "Abort [" + code + "]: " + msg;
  };
}`,
        checklist: [
          "Prefer immutable records for DTOs and message payloads",
          "Eliminate default branches in sealed switches to preserve exhaustiveness",
          "Validate invariants inside compact record constructors",
          "Avoid returning null from public APIs; use Optional or sealed results",
        ],
      },
      {
        id: "java-vthreads",
        title: "Virtual Threads for High-Throughput I/O",
        level: "Industry Concurrency",
        language: "java",
        goal: "Serve thousands of blocking network calls simultaneously with simple, readable thread-per-request code.",
        architecture: "Java 21 virtual threads mount on a small pool of OS carrier threads and park cleanly during socket I/O. Avoid thread-local bloat and synchronized pinning.",
        code: `import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;

public List<Integer> checkEndpoints(List<URI> uris) throws Exception {
  var client = HttpClient.newBuilder()
      .connectTimeout(Duration.ofSeconds(3))
      .build();

  try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    List<Future<Integer>> futures = uris.stream()
        .map(uri -> executor.submit(() -> {
          var req = HttpRequest.newBuilder(uri)
              .timeout(Duration.ofSeconds(5))
              .GET().build();
          return client.send(req, HttpResponse.BodyHandlers.discarding()).statusCode();
        }))
        .toList();

    List<Integer> codes = new ArrayList<>();
    for (var f : futures) codes.add(f.get());
    return codes;
  }
}`,
        checklist: [
          "Never pool virtual threads; create one per task via try-with-resources",
          "Replace synchronized around blocking I/O with ReentrantLock",
          "Set explicit connect and request timeouts on every HttpClient call",
          "Monitor GC pause times and allocation rates with JDK Flight Recorder (JFR)",
        ],
      },
      {
        id: "java-junit",
        title: "JUnit 5 Testing & Contract Verification",
        level: "Industry Quality",
        language: "java",
        goal: "Write fast, deterministic unit and parameterized tests that protect refactors in CI/CD pipelines.",
        architecture: "Isolate business rules behind clean interfaces, inject clocks/repositories, and run integration tests against real containers when needed.",
        code: `import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import static org.junit.jupiter.api.Assertions.assertEquals;

class TariffCalculatorTest {
  @ParameterizedTest
  @CsvSource({
      "0, 0.00",
      "100, 12.00",
      "250, 34.50"
  })
  void calculatesTieredEnergyCost(int kwh, double expectedUsd) {
    double base = Math.min(kwh, 100) * 0.12;
    double excess = Math.max(0, kwh - 100) * 0.15;
    assertEquals(expectedUsd, base + excess, 1e-6);
  }
}`,
        checklist: [
          "Keep unit tests sub-second with zero external network calls",
          "Use Maven/Gradle wrapper (./mvnw or ./gradlew) for reproducible builds",
          "Configure Actuator /health and /metrics endpoints for observability",
          "Pin container heap sizing with -XX:MaxRAMPercentage=75.0",
        ],
      },
    ],
    capstone: "Deliver a Java 21 REST service using virtual threads, immutable record DTOs, JUnit 5 tests, Dockerfile containerization, and JFR latency profiling.",
  },

  git: {
    id: "git",
    title: "Git & DevOps",
    subtitle: "From first commit to bisect, signed releases & CI/CD automation",
    coreSummary: "34 core lessons · 6 stages",
    tiers: [
      { level: "Beginner", scope: "Init, stage, commit, status & log" },
      { level: "Intermediate", scope: "Branching, merging & conflict resolution" },
      { level: "Advanced", scope: "Remotes, rebase, undo & Pull Requests" },
      { level: "Industry Capstone", scope: "bisect, reflog, worktrees, Actions CI & signed tags" },
    ],
    standards: ["Conventional Commits", "Trunk-Based / PR Flow", "GitHub Actions", "SemVer 2.0", "SSH/GPG Signing"],
    labs: [
      {
        id: "git-bisect",
        title: "Automated Regression Hunting with git bisect",
        level: "Advanced Debugging",
        language: "bash",
        goal: "Pinpoint the exact commit that broke a build or test across 1,000 commits in ~10 steps (O(log n)).",
        architecture: "git bisect performs binary search over commit history. Passing a test command turns debugging into a completely hands-free operation.",
        code: `# Start binary search between broken HEAD and known-good release tag
git bisect start HEAD v2.4.0

# Let Git run your test script automatically at each midpoint
git bisect run npm test

# Inspect the offending commit once found
git show HEAD --stat

# Always clean up and return to your branch
git bisect reset`,
        checklist: [
          "Use a fast, deterministic exit-code test script (0 = good, 1 = bad)",
          "Return exit code 125 for untestable commits that fail to compile",
          "Record the culprit SHA in the incident postmortem PR",
          "Write a regression test before closing the ticket",
        ],
      },
      {
        id: "git-recovery",
        title: "Reflog Recovery & Multi-Branch Worktrees",
        level: "Industry Workflow",
        language: "bash",
        goal: "Recover accidentally dropped commits and review hotfixes without stashing uncommitted work.",
        architecture: "Reflog tracks every HEAD movement locally for ~90 days. Worktrees attach separate working directories to the same .git object database.",
        code: `# Recover a commit after a mistaken hard reset
git reflog --date=relative -n 15
git branch rescue/recovered-work HEAD@{3}

# Work on a production hotfix in parallel without touching your WIP
git worktree add ../codnivo-hotfix main
# Fix, commit, push inside ../codnivo-hotfix, then remove cleanly
git worktree remove ../codnivo-hotfix

# Sign release tags cryptographically (SSH or GPG)
git tag -s v2.5.0 -m "feat: release v2.5.0"
git verify-tag v2.5.0`,
        checklist: [
          "Prefer git revert over force-push on shared branches (main/release)",
          "Use git push --force-with-lease instead of --force on feature branches",
          "Keep PRs atomic, small (<400 lines), and linked to an issue",
          "Enable branch protection rules requiring passing CI and 1+ review",
        ],
      },
      {
        id: "git-ci",
        title: "Production GitHub Actions CI Pipeline",
        level: "Industry CI/CD",
        language: "yaml",
        goal: "Automate linting, unit tests, security audits, and reproducible builds on every Pull Request.",
        architecture: "Least-privilege permissions, pinned runner/action versions, dependency caching, and fail-fast checks ensure broken code never reaches main.",
        code: `name: CI
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: "npm"
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build`,
        checklist: [
          "Commit lockfiles and install with npm ci for deterministic builds",
          "Set permissions: contents: read by default for least privilege",
          "Never echo secrets or commit .env files (scan with gitleaks)",
          "Follow Conventional Commits (feat:, fix:, chore:) for automated changelogs",
        ],
      },
    ],
    capstone: "Configure a protected repository with Conventional Commits, PR templates, SSH-signed SemVer release tags, and a passing CI workflow that runs lint, tests, and build.",
  },

  arduino: {
    id: "arduino",
    title: "Arduino Uno / AVR",
    subtitle: "From Blink to non-blocking FSMs, hardware timers, Modbus & KiCad DFM",
    coreSummary: "37 core lessons · 6 stages",
    tiers: [
      { level: "Beginner", scope: "digitalWrite, LEDs, buttons & analogRead" },
      { level: "Intermediate", scope: "PWM, servos, ultrasonic, DHT22 & LCD1602" },
      { level: "Advanced", scope: "I²C OLED, BME280, SPI TFT, NeoPixels & MAX7219" },
      { level: "Industry Capstone", scope: "FSMs, Timer1 ISRs, Watchdog, CRC-16 frames & power" },
    ],
    standards: ["IEC 61131 / FSM", "RS-485 / Modbus RTU", "CRC-16/MODBUS", "AVR Libc", "KiCad DFM"],
    labs: [
      {
        id: "ard-fsm",
        title: "Non-Blocking State Machine + Watchdog",
        level: "Industry Firmware",
        language: "cpp",
        goal: "Eliminate delay() so sensors, debounced buttons, displays, and safety watchdogs run deterministically in parallel.",
        architecture: "Use unsigned subtraction (millis() - prev >= interval) which handles the 49.7-day uint32 rollover cleanly, paired with AVR's hardware watchdog timer.",
        code: `#include <avr/wdt.h>

enum class State : uint8_t { IDLE, ARMED, ALARM };
State state = State::IDLE;
uint32_t stateEnteredMs = 0;
uint32_t lastSampleMs = 0;

void transitionTo(State next, uint32_t now) {
  state = next;
  stateEnteredMs = now;
}

void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(8, OUTPUT);
  wdt_enable(WDTO_2S); /* Auto-reset if loop stalls > 2s */
}

void loop() {
  wdt_reset();
  const uint32_t now = millis();

  if (now - lastSampleMs >= 50u) {
    lastSampleMs = now;
    const bool pressed = (digitalRead(2) == LOW);
    if (state == State::IDLE && pressed) transitionTo(State::ARMED, now);
    else if (state == State::ARMED && (now - stateEnteredMs >= 3000u)) {
      transitionTo(State::ALARM, now);
    } else if (state == State::ALARM && pressed) {
      transitionTo(State::IDLE, now);
    }
    digitalWrite(8, state == State::ALARM);
  }
}`,
        checklist: [
          "Never use delay() in production control loops",
          "Always compute elapsed time with unsigned subtraction (now - start)",
          "Enable hardware WDT and test recovery from an induced infinite loop",
          "Reserve SRAM carefully: keep constant strings in Flash with F(\"...\")",
        ],
      },
      {
        id: "ard-crc",
        title: "Framed Binary Telemetry with CRC-16",
        level: "Industrial Protocols",
        language: "cpp",
        goal: "Detect bit flips on noisy UART or RS-485 industrial buses using Modbus-standard CRC-16 checksums.",
        architecture: "Fixed start-of-frame marker + length + payload + little-endian CRC-16 prevents partial frames from corrupting actuators.",
        code: `uint16_t crc16Modbus(const uint8_t *data, size_t len) {
  uint16_t crc = 0xFFFFu;
  for (size_t i = 0; i < len; ++i) {
    crc ^= data[i];
    for (uint8_t b = 0; b < 8; ++b) {
      crc = (crc & 1u) ? ((crc >> 1) ^ 0xA001u) : (crc >> 1);
    }
  }
  return crc;
}

void sendFrame(uint8_t cmd, int16_t value) {
  uint8_t frame[6] = { 0xAA, cmd, (uint8_t)(value & 0xFF), (uint8_t)(value >> 8), 0, 0 };
  uint16_t crc = crc16Modbus(frame, 4);
  frame[4] = (uint8_t)(crc & 0xFF);
  frame[5] = (uint8_t)(crc >> 8);
  Serial.write(frame, sizeof(frame));
}`,
        checklist: [
          "Validate both frame length and CRC before executing any actuator command",
          "Add TVS diodes and differential transceivers (MAX485) for long cables",
          "Never use dynamic String concatenation inside loop() on 2 KB SRAM",
          "Confirm brownout detection (BOD) fuses are enabled at 4.3 V for 16 MHz Uno",
        ],
      },
    ],
    capstone: "Architect a fault-tolerant environmental controller with a non-blocking FSM, hardware watchdog, CRC-16 serial protocol, and an exported BOM verified in the 3D lab's DRC drawer.",
  },

  esp32: {
    id: "esp32",
    title: "ESP32 IoT",
    subtitle: "From GPIO & Wi-Fi to dual-core FreeRTOS, mTLS MQTT & signed OTA",
    coreSummary: "26 core lessons · 6 stages",
    tiers: [
      { level: "Beginner", scope: "GPIO, ADC, capacitive touch & PWM" },
      { level: "Intermediate", scope: "Sensors, buttons, LCD1602 & Wi-Fi basics" },
      { level: "Advanced", scope: "OLED, TFT LCD, NeoPixels, BLE & MQTT" },
      { level: "Industry Capstone", scope: "FreeRTOS queues/TWDT, TLS MQTT, OTA & deep sleep" },
    ],
    standards: ["ESP-IDF v5", "FreeRTOS SMP", "MQTT 5 + mTLS", "Signed OTA", "NVS Flash", "Power Budgeting"],
    labs: [
      {
        id: "esp-freertos",
        title: "Dual-Core FreeRTOS Queue & Task Watchdog",
        level: "Industry RTOS",
        language: "cpp",
        goal: "Isolate deterministic sensor sampling (Core 1) from bursty Wi-Fi/TLS networking (Core 0) using lock-free queues.",
        architecture: "Pin real-time acquisition to Core 1 and networking to Core 0. Pass fixed-size structs through xQueueSend instead of sharing mutable globals.",
        code: `#include <freertos/FreeRTOS.h>
#include <freertos/task.h>
#include <freertos/queue.h>
#include <esp_task_wdt.h>

struct Sample { uint32_t tsMs; uint16_t adc; };
static QueueHandle_t sampleQ;

void sensorTask(void *) {
  esp_task_wdt_add(nullptr);
  TickType_t lastWake = xTaskGetTickCount();
  for (;;) {
    Sample s{ millis(), (uint16_t)analogRead(34) };
    xQueueOverwrite(sampleQ, &s); /* Latest-value mailbox */
    esp_task_wdt_reset();
    vTaskDelayUntil(&lastWake, pdMS_TO_TICKS(50));
  }
}

void netTask(void *) {
  Sample s;
  for (;;) {
    if (xQueueReceive(sampleQ, &s, pdMS_TO_TICKS(500))) {
      Serial.printf("{\"ts\":%u,\"adc\":%u}\n", s.tsMs, s.adc);
    }
  }
}

void setup() {
  Serial.begin(115200);
  sampleQ = xQueueCreate(1, sizeof(Sample));
  xTaskCreatePinnedToCore(sensorTask, "sensor", 4096, nullptr, 4, nullptr, 1);
  xTaskCreatePinnedToCore(netTask, "net", 8192, nullptr, 2, nullptr, 0);
}`,
        checklist: [
          "Avoid heap allocation inside high-frequency sensor tasks",
          "Check uxTaskGetStackHighWaterMark() to prevent silent stack overflows",
          "Keep ISRs minimal: defer work using vTaskNotifyGiveFromISR()",
          "Avoid GPIO 34–39 for outputs and watch strapping pins (0, 2, 12, 15)",
        ],
      },
      {
        id: "esp-sleep",
        title: "Battery-Life Deep Sleep & RTC Wake",
        level: "Low-Power IoT",
        language: "cpp",
        goal: "Drop current draw from ~110 mA active Wi-Fi to ~10–15 µA deep sleep for multi-month battery operation.",
        architecture: "Persist boot counters in RTC_DATA_ATTR slow memory, sample sensors before enabling the Wi-Fi radio, batch uploads, and return to sleep immediately.",
        code: `#include <esp_sleep.h>

RTC_DATA_ATTR uint32_t bootCount = 0;

void setup() {
  Serial.begin(115200);
  bootCount++;
  Serial.printf("Boot #%u (cause=%d)\n", bootCount, esp_sleep_get_wakeup_cause());

  /* Sample sensor quickly, publish over TLS MQTT with cached channel/BSSID */
  esp_sleep_enable_timer_wakeup(60ULL * 1000000ULL); /* 60 seconds */
  Serial.flush();
  esp_deep_sleep_start();
}

void loop() {}`,
        checklist: [
          "Calculate mAh budget: I_avg = (I_active*t_active + I_sleep*t_sleep) / T",
          "Use external voltage divider on 5 V sensors (HC-SR04 ECHO -> 3.3 V)",
          "Enable dual OTA partitions (ota_0 / ota_1) with automatic rollback",
          "Store Wi-Fi credentials in encrypted NVS, never hardcoded in source",
        ],
      },
    ],
    capstone: "Design an encrypted MQTT field sensor running dual-core FreeRTOS tasks, NVS provisioning, signed OTA rollback partitions, and a verified deep-sleep battery budget.",
  },

  pico: {
    id: "pico",
    title: "Raspberry Pi Pico",
    subtitle: "From MicroPython/C GPIO to RP2040 PIO state machines, DMA & multicore",
    coreSummary: "25 core lessons · 6 stages",
    tiers: [
      { level: "Beginner", scope: "Digital I/O, buttons, LEDs & PWM" },
      { level: "Intermediate", scope: "ADC, sensors, servo & LCD1602" },
      { level: "Advanced", scope: "OLED, TFT LCD, NeoPixels & Multicore" },
      { level: "Industry Capstone", scope: "PIO assembly, DMA ping-pong, FIFO & TinyUSB" },
    ],
    standards: ["Pico C SDK", "RP2040 PIO ASM", "DMA Channels", "TinyUSB CDC/HID", "Watchdog"],
    labs: [
      {
        id: "pico-pio",
        title: "Cycle-Accurate PIO Square / Step Generator",
        level: "RP2040 Silicon",
        language: "asm",
        goal: "Generate deterministic MHz-class signals with zero CPU jitter using the RP2040's Programmable I/O block.",
        architecture: "PIO state machines execute single-cycle instructions independently of both Cortex-M0+ cores, making them ideal for WS2812, I²S, or stepper timing.",
        code: `; hello_pwm.pio — toggle 1 pin with deterministic cycle delay
.program square_wave
    pull block      ; wait for half-period count in TX FIFO
    mov y, osr      ; latch count into scratch Y
.wrap_target
    mov x, y
    set pins, 1     ; drive pin HIGH
high_loop:
    jmp x-- high_loop
    mov x, y
    set pins, 0     ; drive pin LOW
low_loop:
    jmp x-- low_loop
.wrap`,
        checklist: [
          "Compute output frequency as f_sys / (2 * clkdiv * (period + 2))",
          "Feed PIO TX FIFOs via DMA for zero-CPU waveform streaming",
          "Use multicore FIFO only for word-sized events; guard shared buffers",
          "Remember RP2040 GPIOs are strictly 3.3 V (not 5 V tolerant)",
        ],
      },
      {
        id: "pico-dma",
        title: "DMA-Driven ADC Capture Without CPU Blocking",
        level: "Industry Performance",
        language: "c",
        goal: "Stream high-rate ADC samples straight into SRAM while both CPU cores run DSP or USB communication.",
        architecture: "Configure DREQ_ADC pacing so the DMA controller moves one 16-bit sample per conversion automatically and raises an IRQ when a block completes.",
        code: `#include "hardware/adc.h"
#include "hardware/dma.h"

#define NSAMPLES 512
static uint16_t capture_buf[NSAMPLES];

void start_adc_dma(int dma_chan) {
  adc_fifo_setup(true, true, 1, false, false);
  adc_set_clkdiv(96.0f); /* ~500 kS/s divided by clock divisor */

  dma_channel_config cfg = dma_channel_get_default_config(dma_chan);
  channel_config_set_transfer_data_size(&cfg, DMA_SIZE_16);
  channel_config_set_read_increment(&cfg, false);
  channel_config_set_write_increment(&cfg, true);
  channel_config_set_dreq(&cfg, DREQ_ADC);

  dma_channel_configure(dma_chan, &cfg, capture_buf, &adc_hw->fifo, NSAMPLES, true);
  adc_run(true);
}`,
        checklist: [
          "Chain two DMA channels (ping-pong) for continuous gapless capture",
          "Add an analog RC anti-aliasing filter before the 12-bit ADC pin",
          "Enable watchdog_enable() and kick only after both cores report healthy",
          "Measure XIP flash cache misses when tuning interrupt latency",
        ],
      },
    ],
    capstone: "Build a real-time dual-core RP2040 data acquisition instrument using ADC + ping-pong DMA on Core 0, PIO pulse generation, and TinyUSB streaming on Core 1.",
  },

  stm32: {
    id: "stm32",
    title: "STM32 Nucleo-F401RE",
    subtitle: "From HAL GPIO to CMSIS registers, 84 MHz clocks, DMA & HardFault recovery",
    coreSummary: "20 core lessons · 6 stages",
    tiers: [
      { level: "Beginner", scope: "GPIO, EXTI buttons, timers & PWM" },
      { level: "Intermediate", scope: "ADC, UART telemetry, I²C & SPI" },
      { level: "Advanced", scope: "Reliability, watchdog, storage & power" },
      { level: "Industry Capstone", scope: "CMSIS registers, circular DMA, NVIC & FreeRTOS" },
    ],
    standards: ["ARM Cortex-M4F", "CMSIS", "STM32CubeHAL / LL", "DMA Circular + IDLE", "SWD / GDB"],
    labs: [
      {
        id: "stm-cmsis",
        title: "Register-Level GPIO & Atomic BSRR Toggle",
        level: "Bare-Metal CMSIS",
        language: "c",
        goal: "Drive PA5 atomically in one clock cycle without read-modify-write race conditions from interrupts.",
        architecture: "ODR |= mask is non-atomic and can be corrupted if an ISR modifies another bit on the same port. Writing BSRR sets/resets bits atomically in hardware.",
        code: `#include "stm32f4xx.h"

void pa5_init(void) {
  RCC->AHB1ENR |= RCC_AHB1ENR_GPIOAEN;   /* Enable GPIOA clock */
  (void)RCC->AHB1ENR;                    /* Read-back delay for clock stabilization */
  GPIOA->MODER &= ~(3u << (5u * 2u));
  GPIOA->MODER |=  (1u << (5u * 2u));    /* General purpose output */
  GPIOA->OSPEEDR |= (2u << (5u * 2u));   /* High speed edge rate */
}

static inline void pa5_set(void)   { GPIOA->BSRR = (1u << 5u); }
static inline void pa5_clear(void) { GPIOA->BSRR = (1u << (5u + 16u)); }`,
        checklist: [
          "Enable peripheral clock (RCC) and read back before accessing registers",
          "Use BSRR instead of ODR read-modify-write when sharing ports with ISRs",
          "Verify PLL tree (84 MHz SYSCLK, 42 MHz APB1, 84 MHz APB2, 2 Flash WS)",
          "Configure NVIC priority grouping before starting FreeRTOS",
        ],
      },
      {
        id: "stm-dma-uart",
        title: "Zero-Copy UART RX with Circular DMA + IDLE",
        level: "Industry Firmware",
        language: "c",
        goal: "Receive variable-length packets at 921,600 baud with minimal interrupts and zero dropped bytes.",
        architecture: "HAL_UARTEx_ReceiveToIdle_DMA fires only on half-transfer, full-transfer, or bus idle line—freeing 99% of CPU cycles compared to byte-by-byte IRQ.",
        code: `#define RX_LEN 256
static uint8_t dma_rx_buf[RX_LEN];
static volatile uint16_t rx_head = 0;

void start_uart_dma(UART_HandleTypeDef *huart) {
  HAL_UARTEx_ReceiveToIdle_DMA(huart, dma_rx_buf, RX_LEN);
  __HAL_DMA_DISABLE_IT(huart->hdmarx, DMA_IT_HT); /* Optional: idle-only */
}

void HAL_UARTEx_RxEventCallback(UART_HandleTypeDef *huart, uint16_t size) {
  if (huart->Instance == USART2) {
    /* Copy [rx_head .. size) into lock-free ring buffer (handle wrap) */
    rx_head = size % RX_LEN;
    /* Re-arm if using Normal mode; Circular mode runs continuously */
  }
}`,
        checklist: [
          "Inspect SCB->CFSR and HFSR in HardFault_Handler to capture exact fault PC",
          "Keep DMA buffers 4-byte aligned and out of CCRAM on parts that block it",
          "Enable Independent Watchdog (IWDG) driven by LSI oscillator",
          "Attach OpenOCD + arm-none-eabi-gdb over SWD for live backtraces",
        ],
      },
    ],
    capstone: "Deliver a deterministic Cortex-M4 monitor running 84 MHz PLL, CMSIS atomic GPIO, circular DMA+IDLE UART framing, IWDG supervision, and HardFault crash-register logging.",
  },

  rpi: {
    id: "rpi",
    title: "Raspberry Pi 4",
    subtitle: "From Python GPIO to systemd daemons, Docker, cross-compiling & edge AI",
    coreSummary: "26 core lessons · 6 stages",
    tiers: [
      { level: "Beginner", scope: "GPIO LEDs, buttons, PWM & wiring" },
      { level: "Intermediate", scope: "Sensors, I²C/SPI buses & camera basics" },
      { level: "Advanced", scope: "On-device AI Vision & Pi 4 workbench" },
      { level: "Industry Capstone", scope: "libgpiod, systemd watchdogs, Docker & aarch64 CI" },
    ],
    standards: ["libgpiod v2", "systemd Watchdog", "Docker Compose", "ONNX Runtime", "aarch64 Linux"],
    labs: [
      {
        id: "rpi-systemd",
        title: "Production systemd Service with Hardware Watchdog",
        level: "Embedded Linux Ops",
        language: "ini",
        goal: "Run edge telemetry and vision daemons reliably across power loss with automatic restart and least privilege.",
        architecture: "Use libgpiod instead of deprecated sysfs GPIO, run as a dedicated non-root user in the gpio group, and emit WatchdogSec heartbeats.",
        code: `[Unit]
Description=Codnivo Edge Telemetry Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
User=telemetry
Group=gpio
SupplementaryGroups=i2c spi video
ExecStart=/opt/telemetry/bin/edge-agent --config /etc/telemetry/config.toml
Restart=on-failure
RestartSec=3
WatchdogSec=15
ProtectSystem=strict
PrivateTmp=true
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target`,
        checklist: [
          "Enable read-only overlayroot on SD cards to prevent corruption on power cut",
          "Use gpiod (character device /dev/gpiochip0), never legacy /sys/class/gpio",
          "Stream structured logs to journald with rate limits",
          "Monitor CPU temperature and throttling flags via vcgencmd get_throttled",
        ],
      },
      {
        id: "rpi-docker",
        title: "Containerized Edge Vision Pipeline (Compose)",
        level: "Industry Deployment",
        language: "yaml",
        goal: "Deploy quantized ONNX vision + MQTT gateway reproducibly across fleets of ARM64 Raspberry Pi nodes.",
        architecture: "Isolate camera access, MQTT credentials, and resource limits inside a multi-arch linux/arm64 Compose stack with automatic rollback.",
        code: `services:
  vision-node:
    image: ghcr.io/example/edge-vision:1.4.0
    restart: unless-stopped
    devices:
      - "/dev/video0:/dev/video0"
    group_add:
      - "video"
    mem_limit: 512m
    environment:
      MODEL_PATH: /models/object_detection_nanodet_2022nov.onnx
      CONF_THRESHOLD: "0.45"
    healthcheck:
      test: ["CMD", "python3", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/healthz')"]
      interval: 30s
      timeout: 5s
      retries: 3`,
        checklist: [
          "Cross-build linux/arm64 images with docker buildx on fast CI runners",
          "Benchmark FPS, memory RSS, and thermal drift over a 1-hour soak test",
          "Quantize FP32 models to INT8/FP16 to double inference throughput",
          "Keep models checksum-verified and signed before OTA rollout",
        ],
      },
    ],
    capstone: "Package an edge AI vision + GPIO alerting node into an ARM64 Docker image supervised by systemd with watchdog recovery, thermal monitoring, and health checks.",
  },
};

export function getTrackMastery(trackId) {
  return industryTracks[trackId] ?? null;
}

export function progressionStats() {
  const tracks = TRACK_ORDER.map((id) => industryTracks[id]);
  const totalLabs = tracks.reduce((sum, t) => sum + t.labs.length, 0);
  const totalStandards = new Set(tracks.flatMap((t) => t.standards)).size;
  return {
    trackCount: tracks.length,
    totalLabs,
    totalStandards,
    tiers: ["Beginner", "Intermediate", "Advanced", "Industry Capstone"],
  };
}
