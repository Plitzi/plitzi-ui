import clsx from 'clsx';
import { useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, memo } from 'react';

import ContainerFloating from '@components/ContainerFloating';
import Flex from '@components/Flex';
import Icon from '@components/Icon';
import InputContainer from '@components/Input/InputContainer';
import useTheme from '@hooks/useTheme';

import { isOptionGroup } from './helpers/utils';
import ListItem from './ListItem';
import SelectInput from './SelectInput';
import SelectList from './SelectList';

import type Select2Styles from './Select2.styles';
import type { variantKeys } from './Select2.styles';
import type { ErrorMessageProps } from '@components/ErrorMessage';
import type { useThemeSharedProps } from '@hooks/useTheme';
import type { CSSProperties, KeyboardEvent, ReactNode, RefObject } from 'react';

const optionsDefault: Option[] = [];

export type Option =
  | ({ label: string; value: string; icon?: ReactNode; disabled?: boolean } & {
      [key in Exclude<string, 'options' | 'label' | 'value' | 'disabled'>]?: unknown;
    })
  | OptionGroup;

export type OptionGroup = {
  icon?: ReactNode;
  label: string;
  disabled?: boolean;
  options: Exclude<Option, OptionGroup>[];
};

type Select2PropsBase = {
  ref?: RefObject<HTMLDivElement | null>;
  id?: string;
  name?: string;
  value?: Exclude<Option, OptionGroup> | string;
  label?: ReactNode;
  options?: Option[] | Promise<Option[]>;
  placeholder?: string;
  disabled?: boolean;
  error?: ErrorMessageProps['message'] | ErrorMessageProps['error'];
  allowCreateOptions?: boolean;
  isSearchable?: boolean;
  autoClose?: boolean;
  clearable?: boolean;
  open?: boolean;
  loading?: boolean;
  allowRemoveOptions?: boolean;
  searchAutoFocus?: boolean;
};

type Select2PropsWithString = Select2PropsBase & {
  valueAsString: true;
  onChange?: (value?: string) => void;
  onRemove?: (value: string) => void;
};

type Select2PropsWithObject = Select2PropsBase & {
  valueAsString?: false;
  onChange?: (value?: Exclude<Option, OptionGroup>) => void;
  onRemove?: (value: Exclude<Option, OptionGroup>) => void;
};

export type Select2Props = (Select2PropsWithString | Select2PropsWithObject) &
  useThemeSharedProps<typeof Select2Styles, typeof variantKeys>;

const Select2 = (props: Select2Props) => {
  const {
    ref,
    className = '',
    id,
    name,
    value,
    options = optionsDefault,
    placeholder = 'Select...',
    label = '',
    size,
    disabled = false,
    error = false,
    allowCreateOptions = false,
    isSearchable = true,
    clearable = true,
    allowRemoveOptions = false,
    open: openProp,
    searchAutoFocus = true,
    autoClose = true,
    loading: loadingProp = false,
    onChange
  } = props;
  const [open, setOpen] = useState(openProp);
  const [loadingOptions, setLoadingOptions] = useState(options instanceof Promise);
  const loading = loadingOptions || loadingProp;
  const classNameTheme = useTheme<typeof Select2Styles, typeof variantKeys>('Select2', {
    className,
    componentKey: [
      'root',
      'listPopup',
      'listPopupInner',
      'inputContainer',
      'placeholder',
      'listMessage',
      'trigger',
      'value'
    ],
    variants: { size }
  });
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const [triggerRect, setTriggerRect] = useState<DOMRect | undefined>();
  const [optionsLoaded, setOptionsLoaded] = useState(() => (!loadingOptions && Array.isArray(options) ? options : []));
  const [optionsCustom, setOptionsCustom] = useState<Option[]>([]);
  useImperativeHandle<HTMLDivElement | null, HTMLDivElement | null>(ref, () => triggerRef.current, [triggerRef]);
  const optionSelected = useMemo(() => {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      const option = optionsLoaded.find(op => {
        if (isOptionGroup(op)) {
          return op.options.find(gop => gop.value === value);
        }

        return op.value === value;
      });

      if (isOptionGroup(option)) {
        return option.options.find(gop => gop.value === value);
      }

      if (!option && value && allowCreateOptions) {
        return { label: typeof value === 'string' ? value : (value as number | boolean).toString(), value };
      }

      return option;
    }

    if (value && typeof value === 'object') {
      return value;
    }

    return undefined;
  }, [allowCreateOptions, optionsLoaded, value]);
  const [search, setSearch] = useState('');
  const listId = useId();
  const popupRef = useRef<HTMLDivElement | null>(null);
  /** The option the keyboard is on: none until an arrow or a search moves it, so what is typed can still be created. */
  const [active, setActive] = useState<Exclude<Option, OptionGroup> | undefined>(undefined);
  const activeId = active ? `${listId}-active` : undefined;

  const handleSearch = useCallback(
    (value: string) => {
      setActive(undefined);
      if (!open && triggerRef.current) {
        triggerRef.current.click();
      }

      setSearch(value);
    },
    [setSearch, open, triggerRef]
  );

  const handleContainerVisible = useCallback((openState: boolean) => {
    setOpen(openState);
    if (openState) {
      return;
    }

    setSearch('');
    setActive(undefined);
    // Closed from inside it, the keyboard goes on from where it was opened, and not from the top of the page.
    const focused = document.activeElement;
    if (!focused || focused === document.body || popupRef.current?.contains(focused)) {
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const handleChange = useCallback(
    (newValue?: Exclude<Option, OptionGroup>) => {
      if (disabled) {
        return;
      }

      if (props.valueAsString) {
        props.onChange?.(newValue?.value);
      } else {
        props.onChange?.(newValue);
      }

      setSearch('');
      if (autoClose && triggerRef.current) {
        triggerRef.current.click();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [disabled, props.valueAsString, props.onChange, autoClose]
  );

  const handleRemove = useCallback(
    (option: Exclude<Option, OptionGroup>) => {
      if (!allowRemoveOptions) {
        return;
      }

      if (option.value === value) {
        onChange?.(undefined);
      }

      if (props.valueAsString) {
        props.onRemove?.(option.value);
      } else {
        props.onRemove?.(option);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allowRemoveOptions, props.valueAsString, props.onRemove]
  );

  const loadOptions = useCallback(async () => {
    let opts = options;
    if (opts instanceof Promise) {
      setLoadingOptions(true);
      setOptionsLoaded([]);
      opts = await opts;
      setLoadingOptions(false);
    }

    setOptionsLoaded(opts);
  }, [options]);

  useEffect(() => {
    void loadOptions();
  }, [options, loadOptions]);

  useEffect(() => {
    if (open) {
      setTriggerRect(triggerRef.current?.getBoundingClientRect());
    } else {
      setTriggerRect(undefined);
    }
  }, [open]);

  useEffect(() => {
    if (!allowCreateOptions || !optionSelected || isOptionGroup(optionSelected)) {
      return;
    }

    if (optionSelected.value && !optionsLoaded.find(op => 'value' in op && op.value === optionSelected.value)) {
      setOptionsCustom(state => {
        if (state.find(op => 'value' in op && op.value === optionSelected.value)) {
          return state;
        }

        const newState = [...state];
        newState.push({ label: optionSelected.label, value: optionSelected.value });

        return newState;
      });
    }

    return () => {
      if (optionSelected.value && !optionsLoaded.find(op => 'value' in op && op.value === optionSelected.value)) {
        setOptionsCustom([]);
      }
    };
  }, [allowCreateOptions, optionSelected, optionsLoaded, value]);

  const optionsFiltered = useMemo(() => {
    const filterItem = (item: Option) =>
      (item.label ? item.label : '').toLowerCase().indexOf(search.toLowerCase()) > -1;
    let result = [...optionsCustom, ...optionsLoaded].map(item => {
      if (isOptionGroup(item)) {
        return {
          icon: item.icon,
          label: item.label,
          disabled: item.disabled,
          options: item.options.filter(filterItem)
        };
      }

      return item;
    });

    result = result.filter(item => {
      if (isOptionGroup(item)) {
        return item.options.length > 0;
      }

      return filterItem(item);
    });

    return result;
  }, [optionsLoaded, optionsCustom, search]);

  const choices = useMemo(
    () =>
      optionsFiltered
        .flatMap(option => (isOptionGroup(option) ? (option.disabled ? [] : option.options) : [option]))
        .filter(option => !option.disabled),
    [optionsFiltered]
  );

  const handleListKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const index = active ? choices.indexOf(active) : -1;
      const moves: Partial<Record<string, number>> = {
        ArrowDown: index >= choices.length - 1 ? 0 : index + 1,
        ArrowUp: index <= 0 ? choices.length - 1 : index - 1
      };
      const next = moves[e.key];
      if (next !== undefined) {
        e.preventDefault();
        e.stopPropagation();
        setActive(choices.at(next));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        // What is typed is made where it can be; elsewhere it finds, and the first found is what is meant.
        const typed = search && allowCreateOptions ? { value: search, label: search } : undefined;
        const chosen = active ?? typed ?? (search ? choices.at(0) : undefined);
        if (chosen) {
          handleChange(chosen);
        }
      } else if (e.key === 'Tab') {
        triggerRef.current?.click();
      }
    },
    [active, allowCreateOptions, choices, handleChange, search]
  );

  const handleTriggerKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (disabled || loading || e.target !== e.currentTarget) {
        return;
      }

      if (open && e.key === 'Escape') {
        e.stopPropagation();
        e.currentTarget.click();
      } else if (open && e.key !== ' ') {
        handleListKeyDown(e);
      } else if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        e.currentTarget.click();
      }
    },
    [disabled, handleListKeyDown, loading, open]
  );

  const handleClickClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onChange?.(undefined);
    },
    [onChange]
  );

  // As wide as its longest option, never narrower than its field: a state read `Focus visib…` in a third of a panel.
  const style = useMemo<CSSProperties>(
    () => ({ width: 'max-content', minWidth: triggerRect?.width, maxWidth: Math.max(triggerRect?.width ?? 0, 360) }),
    [triggerRect]
  );

  return (
    <ContainerFloating
      ref={triggerRef}
      containerTopOffset={error ? -26 : 4}
      containerLeftOffset={0}
      onOpenChange={handleContainerVisible}
      open={openProp}
      loading={loading}
      disabled={disabled}
    >
      <ContainerFloating.Trigger
        className={classNameTheme.trigger}
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-haspopup="listbox"
        aria-expanded={!!open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && !isSearchable ? activeId : undefined}
        aria-disabled={disabled || undefined}
        aria-invalid={error ? true : undefined}
        aria-label={typeof label === 'string' && label ? label : placeholder}
        onKeyDown={handleTriggerKeyDown}
      >
        <InputContainer
          id={id}
          size={size}
          clearable={clearable}
          disabled={disabled}
          label={label}
          error={error}
          loading={loading}
          onClear={handleClickClear}
          className={{ iconFloatingContainer: classNameTheme.inputContainer }}
          value={value}
        >
          <input type="hidden" name={name} className="hidden invisible" />
          <Flex justify="between" items="center" className="min-w-0" grow>
            <div
              className={clsx('truncate select-none', {
                'mr-8': !!error || loading,
                [classNameTheme.placeholder]: !optionSelected?.label,
                [classNameTheme.value]: !!optionSelected?.label
              })}
              title={optionSelected?.label ?? placeholder}
            >
              {optionSelected?.label ?? placeholder}
            </div>
            {!open && <Icon icon="fa-solid fa-chevron-down" />}
            {open && <Icon icon="fa-solid fa-chevron-up" />}
          </Flex>
        </InputContainer>
      </ContainerFloating.Trigger>
      {triggerRect && (
        <ContainerFloating.Content ref={popupRef} className={classNameTheme.listPopup} style={style}>
          {!loading && (
            <div className={classNameTheme.listPopupInner}>
              {isSearchable && open && (
                <SelectInput
                  size={size}
                  value={search}
                  placeholder="Search..."
                  disabled={disabled}
                  autoFocus={searchAutoFocus}
                  listId={listId}
                  activeId={activeId}
                  onChange={handleSearch}
                  onKeyDown={handleListKeyDown}
                />
              )}
              {optionsFiltered.length > 0 && (
                <SelectList
                  id={listId}
                  value={optionSelected?.value}
                  options={optionsFiltered}
                  active={active}
                  activeId={activeId}
                  size={size}
                  allowRemoveOptions={allowRemoveOptions}
                  onChange={handleChange}
                  onRemove={handleRemove}
                />
              )}
            </div>
          )}
          {!loading && allowCreateOptions && search && (
            <ListItem
              className="bg-slate-100 text-blue-500 dark:bg-ui-active dark:text-blue-400"
              prefix="Create:"
              size={size}
              label={search}
              value={search}
              onChange={handleChange}
            />
          )}
          {loading && <div className={classNameTheme.listMessage}>Loading...</div>}
          {!loading && optionsFiltered.length === 0 && <div className={classNameTheme.listMessage}>No Options</div>}
        </ContainerFloating.Content>
      )}
    </ContainerFloating>
  );
};

export default memo(Select2);
