import ColorPicker from '@components/ColorPicker';

import valueField from './valueField';

import type { BaseFormFieldType } from '../Form';
import type { ColorPickerProps } from '@components/ColorPicker';
import type { FieldPath, FieldValues } from 'react-hook-form';

export type FormColorProps<T extends FieldValues, TName extends FieldPath<T>> = ColorPickerProps &
  BaseFormFieldType<T, TName>;

const FormColor = valueField<ColorPickerProps>(ColorPicker);

export default FormColor;
