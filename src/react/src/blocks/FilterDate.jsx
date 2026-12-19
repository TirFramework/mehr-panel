import React, { useMemo } from "react";
import {
  Button,
  Checkbox,
  Col,
  DatePicker,
  Divider,
  Input,
  Row,
  Slider,
} from "antd";
import dayjs from "dayjs";

import FilterCheckboxList from "./FilterCheckboxList";
import JalaliDatePicker from "../components/JalaliDatePicker";
import {
  resolveUseJalali,
  toJalaliDayjs,
} from "../lib/jalaliGenerateConfig";
import { useLanguage } from "../context/LanguageContext";

function toGregorianDayjs(value) {
  if (!value) return null;
  if (dayjs.isDayjs(value)) {
    return value.calendar?.("gregory") || dayjs(value);
  }
  return dayjs(value);
}

function asKeysArray(selectedKeys) {
  if (Array.isArray(selectedKeys)) return selectedKeys;
  if (selectedKeys == null || selectedKeys === "") return [];
  return [selectedKeys];
}

/** Active exclusive "empty / not set" filter — exactly one null key. */
function isEmptyOnlyKeys(keys) {
  return Array.isArray(keys) && keys.length === 1 && keys[0] == null;
}

function hasEmptyOption(list) {
  return list.some((item) => item?.value == null || item?.value === "");
}

function FilterDate({
  setSelectedKeys,
  selectedKeys,
  confirm,
  clearFilters,
  close,
  filters,
  filtersType,
  data,
  options = {},
  hideActions = false,
}) {
  const { t, lang } = useLanguage();
  const keys = asKeysArray(selectedKeys);
  const emptyOnly = isEmptyOnlyKeys(keys);
  const emptyLabel = t.FILTER_EMPTY_VALUE || "—";
  const fieldOptions =
    options && typeof options === "object" && !Array.isArray(options)
      ? options
      : {};
  const jalali = resolveUseJalali(fieldOptions, lang);
  const dateFormat =
    fieldOptions?.dateFormat || (jalali ? "YYYY/MM/DD" : "YYYY-MM-DD");
  const RangePickerComponent = jalali
    ? JalaliDatePicker.RangePicker
    : DatePicker.RangePicker;

  // Select: empty is a normal multi-select option (can combine with others).
  const selectData = useMemo(() => {
    const list = Array.isArray(data) ? [...data] : [];
    if (!hasEmptyOption(list)) {
      list.unshift({ value: null, label: emptyLabel });
    }
    return list;
  }, [data, emptyLabel]);

  const getMarks = (d) => {
    const transformedObject = {};
    if (!Array.isArray(d)) return transformedObject;

    for (const item of d) {
      if (item?.value == null) continue;
      transformedObject[Number(item.value)] = item.label;
    }

    return transformedObject;
  };

  const getMin = (d) => {
    if (!Array.isArray(d) || d.length === 0) return 0;
    return Number(d[0]?.value) || 0;
  };

  const getMax = (d) => {
    if (!Array.isArray(d) || d.length === 0) return 0;
    return Number(d[d.length - 1]?.value) || 0;
  };

  const hasSelection = keys.length > 0;

  const sliderReady =
    Array.isArray(data) &&
    data.length > 0 &&
    data[0]?.value != null &&
    data[data.length - 1]?.value != null;

  const onEmptyOnlyChange = (checked) => {
    setSelectedKeys(checked ? [null] : []);
  };

  const showExclusiveEmpty =
    filtersType === "Search" ||
    filtersType === "DatePicker" ||
    filtersType === "Slider";

  return (
    <div
      className={`custom-filter${filtersType === "Select" ? " custom-filter--select" : ""}`}
    >
      {filtersType === "DatePicker" && (
        <RangePickerComponent
          size="small"
          disabled={emptyOnly}
          format={dateFormat}
          value={
            !emptyOnly && keys.length >= 2
              ? [
                  jalali ? toJalaliDayjs(keys[0]) : dayjs(keys[0]),
                  jalali ? toJalaliDayjs(keys[1]) : dayjs(keys[1]),
                ]
              : null
          }
          onChange={(dates) => {
            setSelectedKeys(
              dates
                ? [
                    toGregorianDayjs(dates[0]).startOf("day").toISOString(),
                    toGregorianDayjs(dates[1]).endOf("day").toISOString(),
                  ]
                : []
            );
          }}
          allowClear={false}
        />
      )}

      {filtersType === "Slider" && sliderReady && (
        <div style={{ padding: "0 16px" }}>
          <Slider
            size={"small"}
            style={{ width: "200px" }}
            disabled={emptyOnly}
            min={getMin(data)}
            max={getMax(data)}
            range
            marks={getMarks(data)}
            value={
              !emptyOnly && keys.length > 0
                ? keys
                : [getMin(data), getMax(data)]
            }
            onChange={(val) => {
              setSelectedKeys(val);
            }}
          />
        </div>
      )}
      {filtersType === "Slider" && !sliderReady && (
        <div
          style={{ padding: "8px 0", color: "rgba(0,0,0,0.45)", fontSize: 12 }}
        >
          {t.FILTER_NO_ITEMS}
        </div>
      )}
      {filtersType === "Search" && (
        <Input
          value={emptyOnly ? "" : (keys[0] ?? "")}
          placeholder={t.SEARCH}
          size="small"
          disabled={emptyOnly}
          onChange={(e) => {
            const value = e.target.value;
            setSelectedKeys(value === "" ? [] : [value]);
          }}
          onPressEnter={() => {
            if (hideActions) return;
            confirm();
            close();
          }}
        />
      )}

      {filtersType === "Select" && (
        <FilterCheckboxList
          data={selectData}
          selectedKeys={keys}
          setSelectedKeys={setSelectedKeys}
          confirm={confirm}
          close={close}
          hideActions={hideActions}
        />
      )}

      {showExclusiveEmpty && (
        <div className="custom-filter__empty">
          <Checkbox
            checked={emptyOnly}
            onChange={(e) => onEmptyOnlyChange(e.target.checked)}
          >
            {t.FILTER_EMPTY_ONLY || emptyLabel}
          </Checkbox>
        </div>
      )}

      {!hideActions && (
        <>
          <div>
            <Divider style={{ margin: "8px" }} />
          </div>
          <Row justify={"space-between"}>
            <Col>
              <Button
                type="link"
                size="small"
                disabled={!hasSelection}
                onClick={() => {
                  clearFilters();
                }}
              >
                {t.RESET}
              </Button>
            </Col>
            <Col>
              <Button
                type="primary"
                size="small"
                onClick={() => {
                  confirm();
                  close();
                }}
              >
                {t.FILTER}
              </Button>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
}

export default FilterDate;
