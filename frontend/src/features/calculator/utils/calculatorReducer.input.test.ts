import { describe, expect, it } from 'vitest'

import { expectTransition, state, states, type Transition } from './reducerStates'

import type { CalculatorAction } from '../types/calculator'
import { calculatorReducer } from './calculatorReducer'

const seven: CalculatorAction = { type: 'digit', digit: '7' }
const point: CalculatorAction = { type: 'decimalPoint' }
const sign: CalculatorAction = { type: 'toggleSign' }
const backspace: CalculatorAction = { type: 'backspace' }
const clear: CalculatorAction = { type: 'clear' }
const reuse: CalculatorAction = { type: 'reuse', value: '930' }

const transitions: Transition[] = [
  ['initial', seven, { value: '7', entering: true }],
  ['typing', seven, { value: '127' }],
  ['operatorChosen', seven, { value: '7', entering: true }],
  ['secondOperand', seven, { value: '57' }],
  ['result', seven, { value: '7', entering: true, completed: null }],
  ['unaryOperand', seven, { value: '7', entering: true, completed: null }],
  ['failed', seven, { value: '7', entering: true, error: null }],

  ['initial', point, { value: '0.', entering: true }],
  ['typing', point, { value: '12.' }],
  ['operatorChosen', point, { value: '0.', entering: true }],
  ['secondOperand', point, { value: '5.' }],
  ['result', point, { value: '0.', entering: true, completed: null }],
  ['unaryOperand', point, { value: '0.', entering: true, completed: null }],
  ['failed', point, { value: '0.', entering: true, error: null }],

  ['initial', sign, {}],
  ['typing', sign, { value: '-12' }],
  ['operatorChosen', sign, { value: '-20' }],
  ['secondOperand', sign, { value: '-5' }],
  ['result', sign, { value: '-32.4975' }],
  ['unaryOperand', sign, { value: '-0.1' }],
  ['failed', sign, { value: '4' }],

  ['initial', backspace, {}],
  ['typing', backspace, { value: '1' }],
  ['operatorChosen', backspace, {}],
  ['secondOperand', backspace, { value: '0' }],
  ['result', backspace, {}],
  ['unaryOperand', backspace, {}],
  ['failed', backspace, {}],

  ['initial', clear, states.initial],
  ['typing', clear, states.initial],
  ['operatorChosen', clear, states.initial],
  ['secondOperand', clear, states.initial],
  ['result', clear, states.initial],
  ['unaryOperand', clear, states.initial],
  ['failed', clear, states.initial],

  ['initial', reuse, { value: '930' }],
  ['typing', reuse, { value: '930', entering: false }],
  ['operatorChosen', reuse, { value: '930' }],
  ['secondOperand', reuse, { value: '930', entering: false }],
  ['result', reuse, { value: '930', completed: null }],
  ['unaryOperand', reuse, { value: '930', completed: null }],
  ['failed', reuse, { value: '930', error: null }],
]

const edits: [string, string, CalculatorAction, string][] = [
  ['a digit replaces a lone zero', '0', seven, '7'],
  ['a thirteenth digit is ignored', '123456789012', seven, '123456789012'],
  ['the sign and the point do not count towards the cap', '-12345.678901', seven, '-12345.6789017'],
  ['the cap holds for a signed decimal', '-12345.6789012', seven, '-12345.6789012'],
  ['a second decimal point is ignored', '1.5', point, '1.5'],
  ['the sign toggles back off', '-12', sign, '12'],
  ['zero has no sign', '0', sign, '0'],
  ['zero with a point has no sign', '0.', sign, '0.'],
  ['backspace removes a decimal digit', '1.5', backspace, '1.'],
  ['backspace removes the point', '1.', backspace, '1'],
  ['backspace on the last digit leaves zero', '7', backspace, '0'],
  ['backspace on the last negative digit leaves zero', '-5', backspace, '0'],
  ['backspace never leaves a negative zero', '-0.', backspace, '0'],
]

describe('calculator reducer: entering a number', () => {
  it.each(transitions)('%s + %j', expectTransition)

  it.each(edits)('%s', (_, value, action, expected) => {
    const typing = state({ value, entering: true })

    expect(calculatorReducer(typing, action)).toEqual({ ...typing, value: expected })
  })

  it('keeps what was being typed while results are browsed, and puts it back', () => {
    const browsed = calculatorReducer(states.secondOperand, { type: 'browse', value: '930' })
    const further = calculatorReducer(browsed, { type: 'browse', value: '0.3' })

    expect(browsed).toEqual({
      ...states.secondOperand,
      value: '930',
      entering: false,
      draft: states.secondOperand,
    })
    expect(further.draft).toEqual(states.secondOperand)
    expect(calculatorReducer(further, { type: 'restore' })).toEqual(states.secondOperand)
  })

  it('ends browsing on any other key, and has nothing to restore without it', () => {
    const browsed = calculatorReducer(states.typing, { type: 'browse', value: '930' })

    expect(calculatorReducer(browsed, seven).draft).toBeNull()
    expect(calculatorReducer(states.typing, { type: 'restore' })).toEqual(states.typing)
  })

  it('types a number digit by digit', () => {
    const keys: CalculatorAction[] = [
      { type: 'digit', digit: '0' },
      { type: 'digit', digit: '1' },
      point,
      { type: 'digit', digit: '0' },
      { type: 'digit', digit: '5' },
      sign,
    ]

    expect(keys.reduce(calculatorReducer, states.initial)).toEqual(
      state({ value: '-1.05', entering: true }),
    )
  })
})
