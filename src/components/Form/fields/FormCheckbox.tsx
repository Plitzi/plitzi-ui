/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import Checkbox from '@components/Checkbox';

import type { BaseFormFieldType } from '../Form';
import type { CheckboxProps } from '@components/Checkbox';
import type { ChangeEvent, RefObject } from 'react';
import type { FieldValues, ControllerProps, FieldPath } from 'react-hook-form';

export type FormCheckboxProps<T extends FieldValues, TName extends FieldPath<T>> = CheckboxProps &
  BaseFormFieldType<T, TName>;

const FormCheckbox = <T extends FieldValues, TName extends FieldPath<T>>(props: FormCheckboxProps<T, TName>) => {
  const { control } = useFormContext<T>();
  const { onChange: onChangeProp } = props;

  const handleChange = useCallback(
    (onChange: (...event: any[]) => void) => (event: ChangeEvent<HTMLInputElement>) => {
      // The field holds whether it is ticked, never the change event.
      onChange(event.target.checked);
      onChangeProp?.(event);
    },
    [onChangeProp]
  );

  const renderMemo = useMemo<ControllerProps<T>['render']>(
    () =>
      function Render({ field: { ref, value, onChange, name }, fieldState: { error: fieldError } }) {
        // eslint-disable-next-line react-hooks/exhaustive-deps
        const onChangeMemo = useMemo(() => handleChange(onChange), [onChange, handleChange]);

        return (
          <Checkbox
            {...props}
            ref={ref as unknown as RefObject<HTMLInputElement>}
            checked={value === true}
            name={name}
            error={fieldError?.message}
            onChange={onChangeMemo}
          />
        );
      },
    [props, handleChange]
  );

  return <Controller control={props.control ?? control} name={props.name} render={renderMemo} />;
};

export default FormCheckbox;
