import Select from '@components/Select';

import valueField from './valueField';

import type { BaseFormFieldType } from '../Form';
import type { SelectProps } from '@components/Select';
import type { FieldPath, FieldValues } from 'react-hook-form';

export type FormSelectProps<T extends FieldValues, TName extends FieldPath<T>> = SelectProps &
  BaseFormFieldType<T, TName>;

const FormSelect = valueField<SelectProps>(Select);

export default FormSelect;
