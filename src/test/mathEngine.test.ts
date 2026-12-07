import { describe, it, expect } from 'vitest';
import { evaluateMathExpression, calculateFactorial } from '../lib/mathEngine';

describe('Calculator Engine & Operator Chaining', () => {
  it('correctly evaluates basic arithmetic operations', () => {
    expect(evaluateMathExpression('5+5').result).toBe('10');
    expect(evaluateMathExpression('10-3').result).toBe('7');
    expect(evaluateMathExpression('6×7').result).toBe('42');
    expect(evaluateMathExpression('100÷4').result).toBe('25');
  });

  it('handles operator chaining: 5+5=10 then 10÷2=5', () => {
    const step1 = evaluateMathExpression('5+5');
    expect(step1.result).toBe('10');

    // Chaining: new expression starts with previous result + operator + operand
    const chainedExpr = `${step1.result}÷2`;
    const step2 = evaluateMathExpression(chainedExpr);
    expect(step2.result).toBe('5');
  });

  it('handles operator chaining: 10-3=7 then 7×2=14', () => {
    const step1 = evaluateMathExpression('10−3');
    expect(step1.result).toBe('7');

    const chainedExpr = `${step1.result}×2`;
    const step2 = evaluateMathExpression(chainedExpr);
    expect(step2.result).toBe('14');
  });

  it('handles decimals and complex order of operations', () => {
    expect(evaluateMathExpression('2.5+3.5').result).toBe('6');
    expect(evaluateMathExpression('10+2×5').result).toBe('20');
    expect(evaluateMathExpression('(10+2)×5').result).toBe('60');
    expect(evaluateMathExpression('50%').result).toBe('0.5');
  });

  it('handles division by zero and errors gracefully', () => {
    expect(evaluateMathExpression('5÷0').result).toBe('Infinity');
    expect(evaluateMathExpression('sin(90)').result).toBe('1');
    expect(evaluateMathExpression('√(16)').result).toBe('4');
  });

  it('calculates factorials correctly', () => {
    expect(calculateFactorial(0)).toBe(1);
    expect(calculateFactorial(1)).toBe(1);
    expect(calculateFactorial(5)).toBe(120);
    expect(calculateFactorial(6)).toBe(720);
  });

  it('correctly auto-closes unclosed brackets during evaluation', () => {
    // sin(30 -> auto closed to sin(30) -> 0.5 in deg mode
    expect(evaluateMathExpression('sin(30').result).toBe('0.5');
    // nested unclosed brackets: sin(cos(30 -> auto closed to sin(cos(30))
    const nestedRes = evaluateMathExpression('sin(cos(30');
    expect(nestedRes.result).not.toBe('Error');
    expect(parseFloat(nestedRes.result)).toBeGreaterThan(0);

    expect(evaluateMathExpression('√(16').result).toBe('4');
    expect(evaluateMathExpression('(5+5').result).toBe('10');
    expect(evaluateMathExpression('((2+3)×4').result).toBe('20');
  });

  it('handles implicit multiplication across brackets, constants, and functions', () => {
    expect(evaluateMathExpression('2(3)').result).toBe('6');
    expect(evaluateMathExpression('(2)(3)').result).toBe('6');
    expect(evaluateMathExpression('2(3+4)').result).toBe('14');
    expect(evaluateMathExpression('(2+3)(4+1)').result).toBe('25');
    expect(evaluateMathExpression('5sin(90)').result).toBe('5');
    expect(evaluateMathExpression('2√(16)').result).toBe('8');
    expect(evaluateMathExpression('3π').result).toBeCloseTo(3 * Math.PI, 6);
  });

  it('handles power associativity and nested powers correctly', () => {
    expect(evaluateMathExpression('2^3').result).toBe('8');
    // Right associative: 2^(3^2) = 2^9 = 512
    expect(evaluateMathExpression('2^3^2').result).toBe('512');
    expect(evaluateMathExpression('(2+3)^2').result).toBe('25');
    expect(evaluateMathExpression('2^-1').result).toBe('0.5');
  });

  it('handles factorial inside expressions and postfix syntax', () => {
    expect(evaluateMathExpression('5!').result).toBe('120');
    expect(evaluateMathExpression('5!+10').result).toBe('130');
    expect(evaluateMathExpression('(2+3)!').result).toBe('120');
    expect(evaluateMathExpression('3!×2').result).toBe('12');
  });

  it('handles standard calculator percentage semantics', () => {
    expect(evaluateMathExpression('50%').result).toBe('0.5');
    expect(evaluateMathExpression('200×10%').result).toBe('20');
    expect(evaluateMathExpression('100÷10%').result).toBe('1000');
    // Commercial / everyday addition & subtraction percentages
    expect(evaluateMathExpression('100+10%').result).toBe('110');
    expect(evaluateMathExpression('100-20%').result).toBe('80');
    expect(evaluateMathExpression('250+18%').result).toBe('295');
  });

  it('handles multi-argument functions: mod, pow, min, max', () => {
    expect(evaluateMathExpression('mod(10, 3)').result).toBe('1');
    expect(evaluateMathExpression('mod(14, 5)').result).toBe('4');
    expect(evaluateMathExpression('pow(2, 5)').result).toBe('32');
    expect(evaluateMathExpression('min(15, 3, 9)').result).toBe('3');
    expect(evaluateMathExpression('max(15, 3, 9)').result).toBe('15');
  });

  it('sanitizes trailing operators gracefully on evaluation', () => {
    expect(evaluateMathExpression('5+').result).toBe('5');
    expect(evaluateMathExpression('10×').result).toBe('10');
    expect(evaluateMathExpression('8-').result).toBe('8');
  });

  it('eliminates IEEE-754 precision artifacts', () => {
    expect(evaluateMathExpression('0.1+0.2').result).toBe('0.3');
    expect(evaluateMathExpression('1-0.9').result).toBe('0.1');
    expect(evaluateMathExpression('0.7+0.1').result).toBe('0.8');
  });

  it('calculates exact degree trigonometry without floating point noise', () => {
    expect(evaluateMathExpression('cos(90)').result).toBe('0');
    expect(evaluateMathExpression('sin(180)').result).toBe('0');
    expect(evaluateMathExpression('tan(45)').result).toBe('1');
    expect(evaluateMathExpression('cos(0)').result).toBe('1');
  });
});

