import Input from '@components/Input';

import valueField from './valueField';

import type { BaseFormFieldType } from '../Form';
import type { InputProps } from '@components/Input';
import type { FieldPath, FieldValues } from 'react-hook-form';

export type FormInputProps<T extends FieldValues, TName extends FieldPath<T>> = InputProps &
  BaseFormFieldType<T, TName>;

const FormInput = valueField<InputProps>(Input);

export default FormInput;
