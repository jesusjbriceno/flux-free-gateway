import { describe, test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { CircuitBreaker, CircuitOpenError } from '../../src/lib/circuit-breaker.js';

describe('CircuitBreaker', () => {
  let cb: CircuitBreaker;

  beforeEach(() => {
    cb = new CircuitBreaker({ name: 'test-provider', failureThreshold: 3, resetTimeoutMs: 100 });
  });

  test('should start in CLOSED state', () => {
    assert.strictEqual(cb.currentState, 'CLOSED');
  });

  test('should stay CLOSED on success', async () => {
    await cb.execute(async () => 'ok');
    assert.strictEqual(cb.currentState, 'CLOSED');
  });

  test('should open after reaching failure threshold', async () => {
    for (let i = 0; i < 3; i++) {
      try {
        await cb.execute(async () => { throw new Error('fail'); });
      } catch {}
    }
    assert.strictEqual(cb.currentState, 'OPEN');
  });

  test('should reject calls when OPEN', async () => {
    // Trip the breaker
    for (let i = 0; i < 3; i++) {
      try {
        await cb.execute(async () => { throw new Error('fail'); });
      } catch {}
    }

    // Next call should be rejected immediately
    try {
      await cb.execute(async () => 'should not reach');
      assert.fail('should not reach');
    } catch (err: any) {
      assert.ok(err instanceof CircuitOpenError);
      assert.ok(err.message.includes('OPEN'));
    }
  });

  test('should transition to HALF_OPEN after reset timeout', async () => {
    // Trip the breaker
    for (let i = 0; i < 3; i++) {
      try {
        await cb.execute(async () => { throw new Error('fail'); });
      } catch {}
    }
    assert.strictEqual(cb.currentState, 'OPEN');

    // Wait for reset timeout
    await new Promise(r => setTimeout(r, 150));
    assert.strictEqual(cb.currentState, 'HALF_OPEN');
  });

  test('should close again after successful call in HALF_OPEN', async () => {
    // Trip the breaker
    for (let i = 0; i < 3; i++) {
      try {
        await cb.execute(async () => { throw new Error('fail'); });
      } catch {}
    }

    // Wait for HALF_OPEN
    await new Promise(r => setTimeout(r, 150));
    assert.strictEqual(cb.currentState, 'HALF_OPEN');

    // Successful call should close
    await cb.execute(async () => 'recovered');
    assert.strictEqual(cb.currentState, 'CLOSED');
  });

  test('should re-open on failure during HALF_OPEN', async () => {
    // Trip the breaker
    for (let i = 0; i < 3; i++) {
      try {
        await cb.execute(async () => { throw new Error('fail'); });
      } catch {}
    }

    // Wait for HALF_OPEN
    await new Promise(r => setTimeout(r, 150));

    // Fail again in HALF_OPEN
    try {
      await cb.execute(async () => { throw new Error('still failing'); });
    } catch {}

    // Should count as another failure (failureCount=4, threshold=3) → OPEN
    assert.strictEqual(cb.currentState, 'OPEN');
  });

  test('manual reset should return to CLOSED', async () => {
    // Trip the breaker
    for (let i = 0; i < 3; i++) {
      try {
        await cb.execute(async () => { throw new Error('fail'); });
      } catch {}
    }
    assert.strictEqual(cb.currentState, 'OPEN');

    cb.reset();
    assert.strictEqual(cb.currentState, 'CLOSED');
  });

  test('should not open before reaching threshold', async () => {
    // Fail only 2 times (threshold is 3)
    for (let i = 0; i < 2; i++) {
      try {
        await cb.execute(async () => { throw new Error('fail'); });
      } catch {}
    }
    assert.strictEqual(cb.currentState, 'CLOSED');

    // Should still allow calls
    const result = await cb.execute(async () => 'still working');
    assert.strictEqual(result, 'still working');
  });
});
