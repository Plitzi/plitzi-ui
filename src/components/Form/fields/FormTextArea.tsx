import TextArea from '@components/TextArea';

import valueField from './valueField';

import type { BaseFormFieldType } from '../Form';
import type { TextAreaProps } from '@components/TextArea';
import type { FieldPath, FieldValues } from 'react-hook-form';

export type FormTextAreaProps<T extends FieldValues, TName extends FieldPath<T>> = TextAreaProps &
  BaseFormFieldType<T, TName>;

const FormTextArea = valueField<TextAreaProps>(TextArea);

export default FormTextArea;
