import React from "react";
import { DatePicker } from "antd";
import faIR from "antd/locale/fa_IR";
import jalaliGenerateConfig from "../lib/jalaliGenerateConfig";

const JALALI_MONTHS =
  "فروردین_اردیبهشت_خرداد_تیر_مرداد_شهریور_مهر_آبان_آذر_دی_بهمن_اسفند".split(
    "_"
  );

/** Ant Design picker locale with Shamsi month names (ConfigProvider fa_IR is Gregorian). */
export const jalaliPickerLocale = {
  ...faIR.DatePicker,
  lang: {
    ...faIR.DatePicker?.lang,
    locale: "fa_IR",
    shortMonths: JALALI_MONTHS,
    shortWeekDays: ["ی", "د", "س", "چ", "پ", "ج", "ش"],
  },
};

const GeneratedPicker = DatePicker.generatePicker(jalaliGenerateConfig);

function wrapPicker(Picker) {
  const Wrapped = React.forwardRef((props, ref) => (
    <Picker
      ref={ref}
      {...props}
      locale={props.locale ?? jalaliPickerLocale}
    />
  ));
  Wrapped.displayName = `Jalali${Picker.displayName || "DatePicker"}`;
  return Wrapped;
}

const JalaliDatePicker = wrapPicker(GeneratedPicker);
JalaliDatePicker.RangePicker = wrapPicker(GeneratedPicker.RangePicker);
JalaliDatePicker.WeekPicker = wrapPicker(GeneratedPicker.WeekPicker);
JalaliDatePicker.MonthPicker = wrapPicker(GeneratedPicker.MonthPicker);
JalaliDatePicker.YearPicker = wrapPicker(GeneratedPicker.YearPicker);
JalaliDatePicker.TimePicker = wrapPicker(GeneratedPicker.TimePicker);
JalaliDatePicker.QuarterPicker = wrapPicker(GeneratedPicker.QuarterPicker);

export default JalaliDatePicker;
