import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  advancePomodoroPhase,
  applyPomodoroConfigToState,
  computeRemainingSecondsFromDeadline,
  createInitialPomodoroState
} from '../src/main/services/pomodoro-logic.ts'
import { DEFAULT_POMODORO_CONFIG } from '../src/shared/ipc-contracts.ts'

describe('Pomodoro V2 Phase & Config Logic', () => {
  it('cycles through focus and short breaks and triggers long_break on the configured cycle', () => {
    const config = {
      ...DEFAULT_POMODORO_CONFIG,
      focusMinutes: 30,
      shortBreakMinutes: 5,
      longBreakMinutes: 20,
      cyclesUntilLongBreak: 3,
      dailyGoalMinutes: 90
    }

    let state = createInitialPomodoroState(config)
    assert.equal(state.mode, 'focus')
    assert.equal(state.totalSeconds, 1800)
    assert.equal(state.completedFocusCycles, 0)

    // Cycle 1: focus -> short_break
    let step = advancePomodoroPhase(state)
    assert.equal(step.completedMode, 'focus')
    assert.equal(step.nextState.mode, 'short_break')
    assert.equal(step.nextState.totalSeconds, 300)
    assert.equal(step.nextState.completedFocusCycles, 1)

    // short_break -> focus (cycle count preserved)
    step = advancePomodoroPhase(step.nextState)
    assert.equal(step.nextState.mode, 'focus')
    assert.equal(step.nextState.completedFocusCycles, 1)

    // Cycle 2: focus -> short_break
    step = advancePomodoroPhase(step.nextState)
    assert.equal(step.nextState.mode, 'short_break')
    assert.equal(step.nextState.completedFocusCycles, 2)

    // short_break -> focus
    step = advancePomodoroPhase(step.nextState)
    assert.equal(step.nextState.mode, 'focus')
    assert.equal(step.nextState.completedFocusCycles, 2)

    // Cycle 3: focus -> long_break
    step = advancePomodoroPhase(step.nextState)
    assert.equal(step.nextState.mode, 'long_break')
    assert.equal(step.nextState.totalSeconds, 1200)
    assert.equal(step.nextState.completedFocusCycles, 3)

    // long_break -> focus (cycle counter resets to 0)
    step = advancePomodoroPhase(step.nextState)
    assert.equal(step.nextState.mode, 'focus')
    assert.equal(step.nextState.completedFocusCycles, 0)
  })

  it('updates remainingSeconds immediately only when idle and preserves active countdown when running', () => {
    const initial = createInitialPomodoroState({ ...DEFAULT_POMODORO_CONFIG })
    const updatedIdle = applyPomodoroConfigToState(initial, {
      ...DEFAULT_POMODORO_CONFIG,
      focusMinutes: 40
    })
    assert.equal(updatedIdle.remainingSeconds, 2400)
    assert.equal(updatedIdle.totalSeconds, 2400)

    const runningState = {
      ...initial,
      status: 'running' as const,
      remainingSeconds: 900
    }
    const updatedRunning = applyPomodoroConfigToState(runningState, {
      ...DEFAULT_POMODORO_CONFIG,
      focusMinutes: 45
    })
    assert.equal(updatedRunning.remainingSeconds, 900)
    assert.equal(updatedRunning.config.focusMinutes, 45)
  })

  it('computes accurate remaining seconds from wall-clock deadline across sleep jumps', () => {
    const startMs = 1_700_000_000_000
    const deadlineMs = startMs + 25 * 60 * 1000

    assert.equal(computeRemainingSecondsFromDeadline(deadlineMs, startMs), 1500)
    assert.equal(
      computeRemainingSecondsFromDeadline(deadlineMs, startMs + 10_200),
      1490
    )
    // Simulated 20-minute OS suspend jump
    assert.equal(
      computeRemainingSecondsFromDeadline(deadlineMs, startMs + 20 * 60 * 1000),
      300
    )
    // Past deadline clamps cleanly to 0
    assert.equal(
      computeRemainingSecondsFromDeadline(deadlineMs, deadlineMs + 5_000),
      0
    )
  })
})
