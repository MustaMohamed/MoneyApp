import { Typography } from 'heroui-native';
import { Controller } from 'react-hook-form';
import { View, useWindowDimensions } from 'react-native';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, useBottomSheetAwareHandlers } from '@/components/ui/sheet';
import { resolveSheetSizeAboveOne } from '@/components/ui/sheet.helpers';
import { Strings } from '@/constants/strings';
import { useIncomeSheet } from '@/modules/budget/screens/budget/components/income_sheet.hook';

export function IncomeSheet() {
  const { state, control, close, setAmountText, save } = useIncomeSheet();
  const { onFocus, onBlur } = useBottomSheetAwareHandlers();
  const { fontScale } = useWindowDimensions();
  const amountLabel = Strings.incomeSheetAmountLabel(state.monthLabel);
  const amountAccessibilityLabel = `${amountLabel}, ${Strings.currencyEgp}`;

  return (
    <Sheet
      blursInputOnClose
      isOpen={state.isOpen}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      title={Strings.incomeSheetTitle}
      size={resolveSheetSizeAboveOne('sm', fontScale, 'xl')}
      isDismissable={!state.saving}
      footer={
        <Button
          variant="primary"
          label={Strings.incomeSheetSaveCta}
          isLoading={state.saving}
          isDisabled={state.saving}
          onPress={() => void save()}
        />
      }
    >
      <View className="px-4 pt-2">
        <Typography className="font-inter text-muted mb-4 text-[12px] leading-5">
          {Strings.incomeSheetDescription(state.monthLabel)}
        </Typography>
        <Controller
          control={control}
          name="amountText"
          render={({ field: { value, onBlur: onFieldBlur }, fieldState }) => {
            const errorMessage = fieldState.error?.message ?? state.errorMessage;
            return (
              <Input
                value={value}
                onChangeText={setAmountText}
                onFocus={onFocus}
                onBlur={(event) => {
                  onFieldBlur();
                  onBlur(event);
                }}
                keyboardType="decimal-pad"
                placeholder={Strings.incomeSheetAmountPlaceholder}
                placeholderColorClassName="text-muted"
                label={amountLabel}
                helperText={
                  state.isPrefilledFromSuggestion ? Strings.incomeSheetSuggestionNote : undefined
                }
                suffix={
                  <Typography className="font-inter-semibold text-muted text-[13px]">
                    {Strings.currencyEgp}
                  </Typography>
                }
                isInvalid={errorMessage !== undefined}
                errorMessage={errorMessage}
                isDisabled={state.saving}
                className="font-sora-bold text-foreground text-[20px]"
                accessibilityLabel={amountAccessibilityLabel}
                accessibilityHint={errorMessage}
              />
            );
          }}
        />
        {state.errorMessage || state.validationMessage ? (
          <View
            accessible
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            accessibilityLabel={state.errorMessage ?? state.validationMessage}
          />
        ) : null}
      </View>
    </Sheet>
  );
}
