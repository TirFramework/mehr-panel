import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button, Checkbox, Input, Tag, Typography } from "antd";
import { LoadingOutlined } from "@ant-design/icons";

import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useLanguage } from "../context/LanguageContext";
import { toAsciiDigits } from "../lib/helpers/localizedDigits";

const LARGE_DATASET_THRESHOLD = 100;
const INITIAL_SCAN_COUNT = 20;
const SCAN_BATCH_COUNT = 40;
const LIST_HEIGHT = 200;
const LIST_MIN_WIDTH = 280;
const LIST_MAX_WIDTH = 420;
const LIST_DEFAULT_WIDTH = 320;
const ITEM_HEIGHT = 36;
const OVERSCAN = 4;
const SEARCH_DEBOUNCE_MS = 200;
const SELECTED_TAGS_MAX_HEIGHT = 88;

const SEARCH_SPLIT = /[\s\u200C]+/;
const TOKEN_BOUNDARY = "(?:^|[\\s\\u200C\\p{P}\\p{S}])";

function FilterLoading() {
  return (
    <LoadingOutlined
      className="filter-checkbox-list__loading-icon"
      spin
    />
  );
}

function normalizeSearchText(text) {
  return toAsciiDigits(text)
    .replace(/[\u064A\u0649]/g, "\u06CC")
    .replace(/\u0643/g, "\u06A9")
    .replace(/\u200C/g, " ")
    .toLowerCase();
}

function tokenizeSearch(text) {
  return normalizeSearchText(text)
    .split(SEARCH_SPLIT)
    .map((token) => token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter(Boolean);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildQueryMatchers(queryTokens) {
  return queryTokens.map(
    (token) => new RegExp(`${TOKEN_BOUNDARY}${escapeRegex(token)}`, "u")
  );
}

function optionMatchesQuery(opt, matchers) {
  if (matchers.length === 0) return true;
  return matchers.every((re) => re.test(opt.searchText));
}

function findHighlightRanges(searchText, queryTokens) {
  if (!searchText || !queryTokens.length) return [];

  const ranges = [];
  for (const token of queryTokens) {
    const re = new RegExp(`${TOKEN_BOUNDARY}${escapeRegex(token)}`, "gu");
    let match;
    while ((match = re.exec(searchText)) !== null) {
      const start = match.index + match[0].length - token.length;
      ranges.push([start, start + token.length]);
      if (match[0].length === 0) re.lastIndex += 1;
    }
  }

  if (ranges.length <= 1) return ranges;

  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [[ranges[0][0], ranges[0][1]]];
  for (let i = 1; i < ranges.length; i++) {
    const last = merged[merged.length - 1];
    const cur = ranges[i];
    if (cur[0] <= last[1]) last[1] = Math.max(last[1], cur[1]);
    else merged.push([cur[0], cur[1]]);
  }
  return merged;
}

function renderHighlightedLabel(label, ranges) {
  if (!ranges.length) return label;

  const nodes = [];
  let cursor = 0;
  for (let i = 0; i < ranges.length; i++) {
    const [start, end] = ranges[i];
    if (start > cursor) nodes.push(label.slice(cursor, start));
    nodes.push(
      <mark key={`${start}-${end}`} className="filter-checkbox-list__mark">
        {label.slice(start, end)}
      </mark>
    );
    cursor = end;
  }
  if (cursor < label.length) nodes.push(label.slice(cursor));
  return nodes;
}

function isBlankLabel(raw) {
  return raw == null || String(raw).trim() === "";
}

function isEmptyFilterValue(value) {
  return value == null || value === "";
}

/** Extra tokens so null/blank options stay findable in filter search. */
const EMPTY_SEARCH_ALIASES = [
  "null",
  "empty",
  "unset",
  "خالی",
  "پر نشده",
  "نال",
  "leer",
];

function buildOptionIndex(data, emptyLabel = "") {
  const source = data ?? [];
  const indexedOptions = new Array(source.length);

  for (let i = 0; i < source.length; i++) {
    const item = source[i];
    const rawLabel = item?.label ?? item?.text;
    const blank = isBlankLabel(rawLabel);
    const emptyValue = isEmptyFilterValue(item?.value);
    const label = blank ? emptyLabel || "—" : String(rawLabel);
    // Null/empty values (and blank labels) stay findable via "خالی" / "empty" search.
    const searchSource =
      blank || emptyValue
        ? [label, ...EMPTY_SEARCH_ALIASES].filter(Boolean).join(" ")
        : label;
    indexedOptions[i] = {
      // Preserve "" vs null — host APIs may treat them differently.
      value: item?.value === undefined ? null : item.value,
      label,
      searchText: normalizeSearchText(searchSource),
    };
  }

  return { indexedOptions, totalCount: source.length };
}

function scanSearchMatches(indexedOptions, matchers, fromIndex, targetCount) {
  const matches = [];
  let i = fromIndex;

  while (i < indexedOptions.length && matches.length < targetCount) {
    const opt = indexedOptions[i++];
    if (optionMatchesQuery(opt, matchers)) {
      matches.push(opt);
    }
  }

  return { matches, nextIndex: i };
}

function estimateListWidth(indexedOptions) {
  if (!indexedOptions.length) return LIST_DEFAULT_WIDTH;

  let longest = "";
  for (let i = 0; i < indexedOptions.length; i++) {
    const label = indexedOptions[i].label;
    if (label.length > longest.length) longest = label;
  }

  const estimated = Math.ceil(longest.length * 8) + 48;
  return Math.min(
    LIST_MAX_WIDTH,
    Math.max(LIST_MIN_WIDTH, estimated)
  );
}

function getVirtualWindow(totalScrollItems, loadedCount, scrollTop) {
  const start = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - OVERSCAN);
  const visibleRows = Math.ceil(LIST_HEIGHT / ITEM_HEIGHT) + OVERSCAN * 2;
  const end = Math.min(loadedCount, start + visibleRows);

  return {
    start,
    end,
    offsetY: start * ITEM_HEIGHT,
    totalHeight: totalScrollItems * ITEM_HEIGHT,
  };
}

const FilterCheckboxRow = React.memo(
  function FilterCheckboxRow({
    label,
    searchText,
    value,
    checked,
    onToggle,
    queryTokens,
  }) {
    const highlighted = useMemo(() => {
      if (!queryTokens?.length) return label;
      return renderHighlightedLabel(
        label,
        findHighlightRanges(searchText, queryTokens)
      );
    }, [label, searchText, queryTokens]);

    return (
      <div
        className={
          checked
            ? "filter-checkbox-list__item filter-checkbox-list__item--selected"
            : "filter-checkbox-list__item"
        }
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Checkbox
          checked={checked}
          onChange={(e) => {
            e.stopPropagation();
            onToggle(value, e.target.checked);
          }}
        >
          <span className="filter-checkbox-list__label" title={label}>
            {highlighted}
          </span>
        </Checkbox>
      </div>
    );
  },
  (prev, next) =>
    prev.value === next.value &&
    prev.label === next.label &&
    prev.searchText === next.searchText &&
    prev.checked === next.checked &&
    prev.onToggle === next.onToggle &&
    prev.queryTokens === next.queryTokens
);

function renderRows(items, selectedSet, onToggle, queryTokens) {
  return items.map((item) => (
    <FilterCheckboxRow
      key={String(item.value)}
      label={item.label}
      searchText={item.searchText}
      value={item.value}
      checked={selectedSet.has(String(item.value))}
      onToggle={onToggle}
      queryTokens={queryTokens}
    />
  ));
}

const FilterScrollList = React.memo(function FilterScrollList({
  items,
  totalScrollItems,
  selectedSet,
  onToggle,
  emptyText,
  isLoadingMore,
  onScroll,
  scrollRef,
  queryTokens,
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const rafRef = useRef(null);
  const contentHeight = totalScrollItems * ITEM_HEIGHT;
  const useVirtual = contentHeight > LIST_HEIGHT;

  const windowRange = useMemo(() => {
    if (!useVirtual) {
      return {
        start: 0,
        end: items.length,
        offsetY: 0,
        totalHeight: totalScrollItems * ITEM_HEIGHT,
      };
    }
    return getVirtualWindow(totalScrollItems, items.length, scrollTop);
  }, [totalScrollItems, items.length, scrollTop, useVirtual]);

  const visibleItems = useMemo(
    () => items.slice(windowRange.start, windowRange.end),
    [items, windowRange.start, windowRange.end]
  );

  const handleScroll = (e) => {
    const top = e.currentTarget.scrollTop;
    if (useVirtual) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => setScrollTop(top));
    }
    onScroll?.(e, top);
  };

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  if (totalScrollItems === 0) {
    return (
      <div
        ref={scrollRef}
        className="filter-checkbox-list__scroll mp-scrollbar"
        style={{ maxHeight: LIST_HEIGHT }}
      >
        <div className="filter-checkbox-list__empty">{emptyText}</div>
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className="filter-checkbox-list__scroll mp-scrollbar"
      style={{ maxHeight: LIST_HEIGHT }}
      onScroll={handleScroll}
    >
      <div
        className="filter-checkbox-list__inner"
        style={{
          height: useVirtual ? windowRange.totalHeight : undefined,
        }}
      >
        <div style={{ paddingTop: windowRange.offsetY }}>
          {renderRows(visibleItems, selectedSet, onToggle, queryTokens)}
        </div>
      </div>

      {isLoadingMore && (
        <div className="filter-checkbox-list__loading-overlay">
          <FilterLoading />
        </div>
      )}
    </div>
  );
});

function FilterStatus({ mode, totalCount, matchCount, hasMore, isLoadingMore, t, formatCount }) {
  const formattedTotal = formatCount(totalCount);

  if (mode === "browse") {
    return (
      <Typography.Text type="secondary" className="filter-checkbox-list__status">
        {t.FILTER_ITEMS_COUNT.replace("{count}", formattedTotal)}
        {isLoadingMore ? " …" : ""}
      </Typography.Text>
    );
  }

  if (mode === "search") {
    return (
      <Typography.Text type="secondary" className="filter-checkbox-list__status">
        {matchCount > 0
          ? t.FILTER_RESULTS_COUNT.replace("{count}", formatCount(matchCount))
          : isLoadingMore
            ? t.FILTER_SEARCHING
            : t.FILTER_ITEMS_COUNT.replace("{count}", formattedTotal)}
        {hasMore && matchCount > 0 ? t.FILTER_SCROLL_FOR_MORE : ""}
        {isLoadingMore && matchCount > 0 ? " …" : ""}
      </Typography.Text>
    );
  }

  return null;
}

function FilterCheckboxList({
  data,
  selectedKeys,
  setSelectedKeys,
  confirm,
  close,
  hideActions = false,
  listDisabled = false,
  belowSearch = null,
}) {
  const { t, formatCount } = useLanguage();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  const [scanTarget, setScanTarget] = useState(INITIAL_SCAN_COUNT);
  const [searchPool, setSearchPool] = useState([]);
  const [scanDone, setScanDone] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const scrollRef = useRef(null);
  const scanIndexRef = useRef(0);
  const searchPoolRef = useRef([]);
  const scanTargetRef = useRef(INITIAL_SCAN_COUNT);
  const selectedKeysRef = useRef(selectedKeys);
  selectedKeysRef.current = selectedKeys;

  const emptyLabel = t.FILTER_EMPTY_VALUE || "—";

  const { indexedOptions, totalCount } = useMemo(
    () => buildOptionIndex(data, emptyLabel),
    [data, emptyLabel]
  );

  const optionsByKey = useMemo(() => {
    const map = new Map();
    for (const opt of indexedOptions) map.set(String(opt.value), opt);
    return map;
  }, [indexedOptions]);

  const selectedSet = useMemo(() => {
    const keys = Array.isArray(selectedKeys) ? selectedKeys : [];
    return new Set(keys.map((k) => String(k)));
  }, [selectedKeys]);

  const queryTokens = useMemo(
    () => tokenizeSearch(debouncedSearch),
    [debouncedSearch]
  );
  const queryMatchers = useMemo(
    () => buildQueryMatchers(queryTokens),
    [queryTokens]
  );
  const isSearching = search.trim() !== debouncedSearch.trim();
  const isLarge = totalCount > LARGE_DATASET_THRESHOLD;
  const isSearchMode = queryTokens.length > 0;

  useEffect(() => {
    setScanTarget(INITIAL_SCAN_COUNT);
    scanTargetRef.current = INITIAL_SCAN_COUNT;
    setSearchPool([]);
    setScanDone(false);
    scanIndexRef.current = 0;
    searchPoolRef.current = [];
    setIsLoadingMore(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [queryTokens, indexedOptions]);

  useEffect(() => {
    if (!isSearchMode) return;

    const needed = scanTargetRef.current;
    let pool = searchPoolRef.current;
    let index = scanIndexRef.current;

    if (pool.length >= needed || index >= indexedOptions.length) {
      setIsLoadingMore(false);
      return;
    }

    setIsLoadingMore(true);

    while (pool.length < needed && index < indexedOptions.length) {
      const { matches, nextIndex } = scanSearchMatches(
        indexedOptions,
        queryMatchers,
        index,
        needed - pool.length
      );
      pool = pool.concat(matches);
      index = nextIndex;
    }

    searchPoolRef.current = pool;
    scanIndexRef.current = index;
    const done = index >= indexedOptions.length;
    setScanDone(done);
    setSearchPool(pool);
    setIsLoadingMore(false);
  }, [isSearchMode, queryMatchers, scanTarget, indexedOptions]);

  const selectedTags = useMemo(() => {
    const keys = Array.isArray(selectedKeys) ? selectedKeys : [];
    const items = [];
    for (const key of keys) {
      const opt = optionsByKey.get(String(key));
      items.push(
        opt ?? {
          value: key,
          label: key == null || key === "" ? emptyLabel : String(key),
        }
      );
    }
    return items;
  }, [selectedKeys, optionsByKey, emptyLabel]);

  const restItems = useMemo(() => {
    const source = isSearchMode ? searchPool : indexedOptions;
    if (selectedSet.size === 0) return source;
    return source.filter((item) => !selectedSet.has(String(item.value)));
  }, [isSearchMode, searchPool, indexedOptions, selectedSet]);

  const removeSelected = useCallback(
    (value) => {
      const keys = Array.isArray(selectedKeysRef.current)
        ? selectedKeysRef.current
        : [];
      setSelectedKeys(keys.filter((k) => String(k) !== String(value)));
    },
    [setSelectedKeys]
  );

  const totalScrollItems = useMemo(() => {
    if (isSearchMode) {
      return scanDone ? restItems.length : totalCount;
    }
    return restItems.length;
  }, [isSearchMode, scanDone, restItems.length, totalCount]);

  const searchHasMore = isSearchMode && !scanDone;

  const allResultsSelected = useMemo(() => {
    if (!isSearchMode || !scanDone || searchPool.length === 0) return false;
    return searchPool.every((item) => selectedSet.has(String(item.value)));
  }, [isSearchMode, scanDone, searchPool, selectedSet]);

  const onScroll = useCallback(
    (_e, scrollTop) => {
      if (!isSearchMode || scanDone) return;

      const visibleRows = Math.ceil(LIST_HEIGHT / ITEM_HEIGHT) + OVERSCAN;
      const targetIndex =
        Math.floor(scrollTop / ITEM_HEIGHT) + visibleRows + SCAN_BATCH_COUNT;

      if (targetIndex > searchPoolRef.current.length) {
        const nextTarget = Math.min(targetIndex, totalCount);
        if (nextTarget > scanTargetRef.current) {
          scanTargetRef.current = nextTarget;
          setScanTarget(nextTarget);
        }
      }
    },
    [isSearchMode, scanDone, totalCount]
  );

  const onToggle = useCallback(
    (value, checked) => {
      const key = String(value);
      const keys = Array.isArray(selectedKeysRef.current)
        ? [...selectedKeysRef.current]
        : [];

      if (checked) {
        if (keys.some((k) => String(k) === key)) return;
        setSelectedKeys([...keys, value]);
        return;
      }

      setSelectedKeys(keys.filter((k) => String(k) !== key));
    },
    [setSelectedKeys]
  );

  const onSelectAllResults = useCallback(() => {
    let pool = searchPoolRef.current;
    let index = scanIndexRef.current;

    if (index < indexedOptions.length) {
      const { matches, nextIndex } = scanSearchMatches(
        indexedOptions,
        queryMatchers,
        index,
        indexedOptions.length
      );
      pool = pool.concat(matches);
      index = nextIndex;
      searchPoolRef.current = pool;
      scanIndexRef.current = index;
      setSearchPool(pool);
      setScanDone(true);
      scanTargetRef.current = Math.max(pool.length, INITIAL_SCAN_COUNT);
      setScanTarget(scanTargetRef.current);
    }

    const keys = Array.isArray(selectedKeysRef.current)
      ? [...selectedKeysRef.current]
      : [];
    const fullySelected =
      pool.length > 0 &&
      pool.every((item) => keys.some((k) => String(k) === String(item.value)));

    if (fullySelected) {
      const remove = new Set(pool.map((item) => String(item.value)));
      setSelectedKeys(keys.filter((k) => !remove.has(String(k))));
      return;
    }

    const have = new Set(keys.map((k) => String(k)));
    const next = [...keys];
    for (const item of pool) {
      const key = String(item.value);
      if (!have.has(key)) {
        next.push(item.value);
        have.add(key);
      }
    }
    setSelectedKeys(next);
  }, [indexedOptions, queryMatchers, setSelectedKeys]);

  const applyFilter = useCallback(() => {
    if (hideActions) return;
    confirm?.();
    close?.();
  }, [hideActions, confirm, close]);

  const onKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter") {
        if (hideActions) return;
        e.preventDefault();
        applyFilter();
        return;
      }

      if (e.key !== "Escape") return;

      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation?.();
      if (search) {
        e.preventDefault();
        setSearch("");
        return;
      }
      if (!hideActions) {
        e.preventDefault();
        close?.();
      }
    },
    [hideActions, applyFilter, search, close]
  );

  const statusMode = useMemo(() => {
    if (isSearchMode && searchPool.length === 0 && scanDone) return "empty";
    if (isSearchMode) return "search";
    if (isLarge) return "browse";
    return null;
  }, [isSearchMode, isLarge, searchPool.length, scanDone]);

  const listWidth = useMemo(
    () => estimateListWidth(indexedOptions),
    [indexedOptions]
  );

  const showSearch = totalCount > 10 || search.length > 0;
  const showSelectAll =
    isSearchMode && (searchPool.length > 0 || !scanDone);
  const emptyText =
    statusMode === "empty" ? t.FILTER_NO_RESULTS : t.FILTER_NO_ITEMS;

  return (
    <div
      className="filter-checkbox-list"
      style={{ width: listWidth }}
      onKeyDown={onKeyDown}
    >
      {showSearch && (
        <Input
          className="filter-checkbox-list__search"
          autoFocus={!hideActions}
          disabled={listDisabled}
          placeholder={
            isLarge
              ? t.FILTER_SEARCH_ITEMS.replace("{count}", formatCount(totalCount))
              : t.FILTER_SEARCH_IN
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
          suffix={isSearching ? <FilterLoading /> : null}
        />
      )}

      {selectedTags.length > 0 && (
        <div
          className="filter-checkbox-list__tags mp-scrollbar"
          style={{ maxHeight: SELECTED_TAGS_MAX_HEIGHT }}
        >
          {selectedTags.map((item) => (
            <Tag
              key={String(item.value)}
              closable={!listDisabled}
              className="filter-checkbox-list__tag"
              onClose={(e) => {
                e.preventDefault();
                removeSelected(item.value);
              }}
              title={item.label}
            >
              <span className="filter-checkbox-list__tag-text">{item.label}</span>
            </Tag>
          ))}
        </div>
      )}

      {belowSearch}

      <div
        className={
          listDisabled
            ? "filter-checkbox-list__body filter-checkbox-list__body--disabled"
            : "filter-checkbox-list__body"
        }
      >
        {(statusMode && statusMode !== "empty") || showSelectAll ? (
          <div className="filter-checkbox-list__toolbar">
            {statusMode && statusMode !== "empty" ? (
              <FilterStatus
                mode={statusMode}
                totalCount={totalCount}
                matchCount={searchPool.length}
                hasMore={searchHasMore}
                isLoadingMore={isLoadingMore}
                t={t}
                formatCount={formatCount}
              />
            ) : (
              <span />
            )}
            {showSelectAll && (
              <Button
                type="link"
                size="small"
                className="filter-checkbox-list__select-all"
                onClick={onSelectAllResults}
              >
                {allResultsSelected
                  ? t.FILTER_UNSELECT_ALL_RESULTS
                  : t.FILTER_SELECT_ALL_RESULTS}
              </Button>
            )}
          </div>
        ) : null}

        <FilterScrollList
          items={restItems}
          totalScrollItems={totalScrollItems}
          selectedSet={selectedSet}
          onToggle={onToggle}
          emptyText={emptyText}
          isLoadingMore={isLoadingMore && isSearchMode}
          onScroll={onScroll}
          scrollRef={scrollRef}
          queryTokens={queryTokens}
        />
      </div>
    </div>
  );
}

export default FilterCheckboxList;
