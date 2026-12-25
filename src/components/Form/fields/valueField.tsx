import { useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import type { BaseFormFieldType } from '../Form';
import type { ComponentType } from 'react';
import type { ControllerProps, FieldPath, FieldValues } from 'react-hook-form';

/** What a control that hands its value over as text takes from its field. */
type ValueControlProps = { onChange?: (value: string) => void };

/** A field of a form drawn by a control that hands its value over as text: its value, its name and its error. */
const valueField = <TProps extends ValueControlProps>(Control: ComponentType<TProps>) => {
  const FormValueField = <T extends FieldValues, TName extends FieldPath<T>>(
    props: TProps & BaseFormFieldType<T, TName>
  ) => {
    const { control } = useFormContext<T>();
    const render = useMemo<ControllerProps<T>['render']>(
      () =>
        ({ field: { ref, value, onChange, name }, fieldState: { error } }) => {
          const handleChange = (changed: string) => {
            onChange(changed);
            props.onChange?.(changed);
          };

          return (
            <Control {...props} ref={ref} value={value} name={name} error={error?.message} onChange={handleChange} />
          );
        },
      [props]
    );

    return <Controller control={props.control ?? control} name={props.name} render={render} />;
  };

  return FormValueField;
};

export default valueField;
