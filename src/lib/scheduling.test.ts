import { describe, expect, it } from 'vitest'
import type { Rig, SchedulingSettings } from '../types'
import {
  atClock,
  getAvailableStartTimes,
  intervalsOverlap,
  seedSchedulingSettings,
  totalBlockMinutes,
  weekHours,
} from './scheduling'
import type { ScheduleState } from './scheduling'

const date = '2026-06-15'

function settings(patch: Partial<SchedulingSettings> = {}): SchedulingSettings {
  return { ...seedSchedulingSettings(), ...patch }
}

function rig(id: string, patch: Partial<Rig> = {}): Rig {
  return {
    id,
    name: id,
    technicianName: 'Alex',
    active: true,
    color: '#D4AF37',
    workingHours: weekHours('08:00', '21:00'),
    googleCalendarConnected: true,
    mockBusyBlocks: [],
    ...patch,
  }
}

const outside = { runtimeMinutes: { coupe: 90, mid: 105, full: 120 } }
const correction = { runtimeMinutes: { coupe: 360, mid: 420, full: 480 } }

function state(patch: Partial<ScheduleState> = {}): ScheduleState {
  return {
    now: atClock(date, '07:00'),
    settings: settings(),
    rigs: [rig('rig-1')],
    bookings: [],
    ...patch,
  }
}

function times(options: { time: string }[]): string[] {
  return options.map((option) => option.time)
}

describe('totalBlockMinutes', () => {
  it('adds runtime, setup, and the travel buffer', () => {
    expect(totalBlockMinutes([outside], 'coupe', settings())).toBe(135)
  })
})

describe('intervalsOverlap', () => {
  it('treats a job that starts when the previous block ends as back-to-back', () => {
    const start = atClock(date, '08:00')
    const end = start + 135 * 60_000
    expect(intervalsOverlap(start, end, end, end + 135 * 60_000)).toBe(false)
    expect(intervalsOverlap(start, end, end - 1, end + 10)).toBe(true)
  })
})

describe('getAvailableStartTimes', () => {
  it('keeps the next grid time free once the buffer has ended', () => {
    const start = atClock(date, '08:00')
    const options = getAvailableStartTimes(date, [outside], 'coupe', state({
      bookings: [{
        id: 'job',
        rigId: 'rig-1',
        start: new Date(start).toISOString(),
        end: new Date(start + 135 * 60_000).toISOString(),
        status: 'confirmed',
      }],
    }))
    const open = times(options)
    expect(open).not.toContain('08:00')
    expect(open).not.toContain('10:00')
    expect(open).toContain('10:30')
  })

  it('rejects a paint correction that would finish after the cutoff', () => {
    const options = getAvailableStartTimes(date, [correction], 'coupe', state())
    const open = times(options)
    expect(open).toContain('12:30')
    expect(open).not.toContain('13:00')
    expect(open).not.toContain('15:00')
  })

  it('blocks a start that overlaps a Google busy block', () => {
    const options = getAvailableStartTimes(date, [outside], 'coupe', state({
      rigs: [rig('rig-1', {
        mockBusyBlocks: [{
          start: new Date(atClock(date, '10:00')).toISOString(),
          end: new Date(atClock(date, '12:00')).toISOString(),
        }],
      })],
    }))
    const open = times(options)
    expect(open).not.toContain('10:00')
    expect(open).not.toContain('09:30')
    expect(open).toContain('12:00')
  })

  it('frees a time when the hold has expired', () => {
    const start = atClock(date, '08:00')
    const booking = {
      id: 'hold',
      rigId: 'rig-1',
      start: new Date(start).toISOString(),
      end: new Date(start + 135 * 60_000).toISOString(),
      status: 'hold' as const,
    }
    const expired = getAvailableStartTimes(date, [outside], 'coupe', state({
      bookings: [{ ...booking, expiresAt: atClock(date, '07:00') - 1 }],
    }))
    const live = getAvailableStartTimes(date, [outside], 'coupe', state({
      bookings: [{ ...booking, expiresAt: atClock(date, '07:00') + 60_000 }],
    }))
    expect(times(expired)).toContain('08:00')
    expect(times(live)).not.toContain('08:00')
  })

  it('assigns the second rig when the first is already booked', () => {
    const start = atClock(date, '08:00')
    const options = getAvailableStartTimes(date, [outside], 'coupe', state({
      rigs: [rig('rig-1'), rig('rig-2')],
      bookings: [{
        id: 'job',
        rigId: 'rig-1',
        start: new Date(start).toISOString(),
        end: new Date(start + 135 * 60_000).toISOString(),
        status: 'confirmed',
      }],
    }))
    expect(options.find((option) => option.time === '08:00')?.rigId).toBe('rig-2')
  })

  it('ignores an inactive rig', () => {
    const start = atClock(date, '08:00')
    const booked = {
      id: 'job',
      rigId: 'rig-1',
      start: new Date(start).toISOString(),
      end: new Date(start + 135 * 60_000).toISOString(),
      status: 'confirmed' as const,
    }
    const options = getAvailableStartTimes(date, [outside], 'coupe', state({
      rigs: [rig('rig-1'), rig('rig-2', { active: false })],
      bookings: [booked],
    }))
    expect(times(options)).not.toContain('08:00')
    const onlyInactive = getAvailableStartTimes(date, [outside], 'coupe', state({
      rigs: [rig('rig-1', { active: false })],
    }))
    expect(onlyInactive).toEqual([])
  })
})
