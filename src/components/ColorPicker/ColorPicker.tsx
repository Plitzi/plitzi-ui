import Sketch from '@uiw/react-color-sketch';
import { useCallback, useMemo, useState, memo } from 'react';
import tinycolor from 'tinycolor2';

import { debounce } from '@/helpers/lodash';
import ContainerFloating from '@components/ContainerFloating';
import useInputField from '@components/Input/hooks/useInputField';
import InputContainer from '@components/Input/InputContainer';
import useDidUpdateEffect from '@hooks/useDidUpdateEffect';
import useTheme from '@hooks/useTheme';

import { isBrowserColor, isValidVariable, objectToHex } from './ColorPickerHelper';

import type ColorPickerStyles from './ColorPicker.styles';
import type { variantKeys } from './ColorPicker.styles';
import type { ErrorMessageProps } from '@components/ErrorMessage';
import type InputStyles from '@components/Input/Input.styles';
import type { useThemeSharedProps } from '@hooks/useTheme';
import type { ColorResult } from '@uiw/color-convert';
import type { ChangeEvent, InputHTMLAttributes, ReactNode, RefObject } from 'react';

export type ColorPickerProps = {
  ref?: RefObject<HTMLInputElement>;
  label?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  error?: ErrorMessageProps['message'] | ErrorMessageProps['error'];
  showAlpha?: boolean;
  allowVariables?: boolean;
  /**
   * The colour the swatch shows for a value the picker cannot read itself — a CSS variable, which the consumer knows the
   * value of. Left out, such a value shows no colour.
   */
  displayColor?: string;
  required?: boolean;
  value?: string;
  delayOnChange?: number;
  allowedWords?: string[];
  onChange?: (value: string) => void;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'onChange' | 'size'> &
  useThemeSharedProps<typeof ColorPickerStyles & typeof InputStyles, typeof variantKeys>;

const ColorPicker = ({
  ref,
  className,
  id,
  label = '',
  placeholder = '',
  readOnly = false,
  required = false,
  disabled = false,
  showAlpha = true,
  allowVariables = false,
  displayColor,
  value = '#ffffff',
  error,
  size,
  intent,
  delayOnChange = 250,
  allowedWords,
  onChange,
  ...inputProps
}: ColorPickerProps) => {
  const classNameTheme = useTheme<typeof ColorPickerStyles, typeof variantKeys>('ColorPicker', {
    className,
    componentKey: ['inputColorContainer', 'input', 'divider', 'colorContainer', 'alpha', 'alphaContainer'],
    variants: { intent, size }
  });
  const field = useInputField({ id, error });
  const [color, setColor] = useState(value);
  const parsedColor = useMemo(() => tinycolor(color), [color]);
  const alpha = useMemo(() => `${Math.round(parsedColor.getAlpha() * 100)}%`, [parsedColor]);
  const isValid = useMemo(() => parsedColor.isValid(), [parsedColor]);
  // What the swatch paints: the value, or — one the picker cannot read, as a variable — the colour the consumer read it as.
  const shown = useMemo(() => {
    if (isValid) {
      return { pure: `#${parsedColor.toHex()}`, color };
    }

    // One the browser knows and the picker does not — `oklch()`, `light-dark()` — is painted as it is written. A variable is
    // the consumer's to read: this document does not hold it.
    if (!displayColor && !color.includes('var(') && isBrowserColor(color)) {
      return { pure: color, color };
    }

    const read = tinycolor(displayColor ?? '');

    return read.isValid() ? { pure: `#${read.toHex()}`, color: displayColor ?? '' } : { pure: '', color: '' };
  }, [isValid, parsedColor, color, displayColor]);

  useDidUpdateEffect(() => {
    setColor(value);
  }, [value]);

  const onChangeDebounced = useMemo(() => {
    if (delayOnChange > 0) {
      return debounce((newColor: ColorResult) => onChange?.(objectToHex(newColor)), delayOnChange);
    }

    return (newColor: ColorResult) => onChange?.(objectToHex(newColor));
  }, [delayOnChange, onChange]);

  const handlePickerChange = useCallback(
    (newColor: ColorResult) => {
      onChangeDebounced(newColor);
      setColor(objectToHex(newColor));
    },
    [onChangeDebounced]
  );

  const handleChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setColor(e.target.value);
  }, []);

  const handleBlur = useCallback(() => {
    // Passing through the field writes nothing: a colour it cannot read was replaced by white on the way out.
    if (color === value) {
      return;
    }

    if (
      isValid ||
      isBrowserColor(color) ||
      (allowVariables && isValidVariable(color)) ||
      allowedWords?.includes(color)
    ) {
      onChange?.(color);
    } else {
      setColor(value);
    }
  }, [allowVariables, allowedWords, color, isValid, onChange, value]);

  return (
    <InputContainer
      className={className}
      id={field.id}
      label={label}
      // loading={loading}
      // clearable={clearable}
      value={value}
      disabled={disabled}
      error={error}
      intent={intent}
      size={size}
      // onClear={handleClickClear}
    >
      <div className={classNameTheme.inputColorContainer}>
        {/* Disabled, neither its swatch opens the picker nor its text is typed in: it was only drawn disabled. */}
        <ContainerFloating closeOnClick={false} containerTopOffset={5} disabled={disabled}>
          <ContainerFloating.Trigger className={classNameTheme.colorContainer}>
            <div className="h-full grow basis-0" style={{ backgroundColor: shown.pure }} />
            <div className="h-full grow basis-0" style={{ backgroundColor: shown.color }} />
          </ContainerFloating.Trigger>
          <ContainerFloating.Content className="z-802">
            <Sketch color={color} onChange={handlePickerChange} />
          </ContainerFloating.Content>
        </ContainerFloating>
        <div className={classNameTheme.divider} />
        <input
          {...field.controlProps}
          {...inputProps}
          ref={ref}
          placeholder={placeholder}
          readOnly={readOnly}
          disabled={disabled}
          required={required}
          className={classNameTheme.input}
          type="text"
          value={color}
          onChange={handleChange}
          onBlur={handleBlur}
        />
        {showAlpha && isValid && (
          <div className={classNameTheme.alphaContainer}>
            <div className={classNameTheme.divider} />
            <div className={classNameTheme.alpha}>{`A: ${alpha}`}</div>
          </div>
        )}
      </div>
    </InputContainer>
  );
};

export default memo(ColorPicker);
