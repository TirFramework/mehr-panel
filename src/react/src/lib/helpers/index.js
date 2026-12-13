import Config from "../../constants/config";

export { onFinish } from "./onFinish";
export { resolveFieldColProps } from "./fieldCol";
export {
  replaceLastNumberFromString,
  findNextName,
  getLastNumber,
} from "./duplicate";
export {
  usesPersianDigits,
  toAsciiDigits,
  toPersianDigits,
  localizeDigits,
  formatLocalizedCount,
} from "./localizedDigits";

const separationRules = ({ pageType, rules, creationRules, updateRules }) => {
  let allRules = [];

  // Collect all rules
  if (rules && Array.isArray(rules)) {
    allRules = [...allRules, ...rules];
  }
  if (
    pageType === "create" &&
    creationRules &&
    Array.isArray(creationRules) &&
    creationRules.length > 0
  ) {
    allRules = [...allRules, ...creationRules];
  }
  if (
    pageType === "edit" &&
    updateRules &&
    Array.isArray(updateRules) &&
    updateRules.length > 0
  ) {
    allRules = [...allRules, ...updateRules];
  }

  if (!allRules || allRules.length === 0) {
    return null;
  }

  // Use a Map to avoid duplicates
  const rulesMap = new Map();

  // Process each rule
  allRules.forEach((rule) => {
    if (typeof rule === "string") {
      // If the rule is a string, parse it
      if (rule.includes("|")) {
        // If it contains |, split it
        const parts = rule.split("|").map((part) => part.trim());
        parts.forEach((part) => {
          const ruleObj = parseRuleString(part);
          if (ruleObj) {
            mergeRule(rulesMap, ruleObj);
          }
        });
      } else {
        // If it does not contain |, parse it directly
        const ruleObj = parseRuleString(rule);
        if (ruleObj) {
          mergeRule(rulesMap, ruleObj);
        }
      }
    } else if (typeof rule === "object") {
      // If the rule is an object, add it directly
      mergeRule(rulesMap, rule);
    }
  });

  // Convert the Map to an array
  const newRules = Array.from(rulesMap.values());

  return newRules.length > 0 ? newRules : null;
};

// Helper to merge rules and avoid duplicates
const mergeRule = (rulesMap, ruleObj) => {
  if (!ruleObj || typeof ruleObj !== "object") {
    return;
  }

  const keys = Object.keys(ruleObj);

  keys.forEach((key) => {
    if (key === "required") {
      // For required, keep true if any rule is true
      if (ruleObj[key] === true) {
        rulesMap.set(key, { required: true });
      }
    } else if (key === "min") {
      // For min, keep the larger value (stricter)
      const existing = rulesMap.get(key);
      if (!existing) {
        rulesMap.set(key, { min: ruleObj[key] });
      } else {
        rulesMap.set(key, { min: Math.max(existing.min, ruleObj[key]) });
      }
    } else if (key === "max") {
      // For max, keep the smaller value (stricter)
      const existing = rulesMap.get(key);
      if (!existing) {
        rulesMap.set(key, { max: ruleObj[key] });
      } else {
        rulesMap.set(key, { max: Math.min(existing.max, ruleObj[key]) });
      }
    } else {
      // For other rules, add if missing
      // If present, merge (for patterns and messages)
      if (!rulesMap.has(key)) {
        rulesMap.set(key, ruleObj);
      } else {
        const existing = rulesMap.get(key);
        rulesMap.set(key, { ...existing, ...ruleObj });
      }
    }
  });
};

// Helper to parse Laravel rule strings
const parseRuleString = (ruleString) => {
  if (!ruleString || typeof ruleString !== "string") {
    return null;
  }

  const trimmedRule = ruleString.trim();

  // required
  if (trimmedRule === "required") {
    return { required: true };
  }

  // nullable
  if (trimmedRule === "nullable") {
    return null; // nullable means not required
  }

  // numeric
  if (trimmedRule === "numeric") {
    return { type: "number" };
  }

  // integer
  if (trimmedRule === "integer") {
    return { type: "number", transform: (value) => Math.floor(value) };
  }

  // min:value
  if (trimmedRule.startsWith("min:")) {
    const value = trimmedRule.split(":")[1];
    return { min: Number(value) };
  }

  // max:value
  if (trimmedRule.startsWith("max:")) {
    const value = trimmedRule.split(":")[1];
    return { max: Number(value) };
  }

  // between:min,max
  if (trimmedRule.startsWith("between:")) {
    const values = trimmedRule.split(":")[1].split(",");
    return {
      min: Number(values[0]),
      max: Number(values[1]),
    };
  }

  // size:value
  if (trimmedRule.startsWith("size:")) {
    const value = trimmedRule.split(":")[1];
    return {
      min: Number(value),
      max: Number(value),
    };
  }

  // email
  if (trimmedRule === "email") {
    return { type: "email" };
  }

  // url
  if (trimmedRule === "url") {
    return { type: "url" };
  }

  // alpha
  if (trimmedRule === "alpha") {
    return {
      pattern: /^[A-Za-z]+$/,
    };
  }

  // alpha_num
  if (trimmedRule === "alpha_num") {
    return {
      pattern: /^[A-Za-z0-9]+$/,
    };
  }

  // digits:value
  if (trimmedRule.startsWith("digits:")) {
    const value = trimmedRule.split(":")[1];
    return {
      pattern: new RegExp(`^\\d{${value}}$`),
    };
  }

  // digits_between:min,max
  if (trimmedRule.startsWith("digits_between:")) {
    const values = trimmedRule.split(":")[1].split(",");
    return {
      pattern: new RegExp(`^\\d{${values[0]},${values[1]}}$`),
    };
  }

  return null;
};

export const getAccept = (rules) => {
  let acceptFormat = [];
  const list = Array.isArray(rules) ? rules : rules != null ? [rules] : [];

  list.forEach((rule) => {
    if (typeof rule !== "string") {
      return;
    }
    if (rule.includes(":")) {
      const ruleArr = rule.split(":");
      const ruleKey = ruleArr[0];

      if (ruleKey === "mimes") {
        const rulevalues = ruleArr[1];
        const rulevaluesArr = rulevalues.split(",");
        rulevaluesArr.forEach((item) => {
          acceptFormat.push(`.${item}`);
        });
      }
    }
  });

  return acceptFormat.join(",");
};

const findValue = (string) => {
  const regex = /:\w+/g;
  let arr = string.match(regex);
  if (arr) {
    // console.log("🚀 ~ file: index.js ~ line 60 ~ findValue ~ arr", arr)
    let str = string.match(regex)[0];
    return str.replace(":", "");
  }
  return true;
};

const capitalize = (s) => {
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const mapErrors = (errors) => {
  let errs = [];
  for (const [key, value] of Object.entries(errors)) {
    errs.push(`${key}: ${value}`);
  }
  return errs;
};

const removeBaseUrl = (str) => {
  return str.replace(Config.apiBaseUrl, "");
};

const removeNullFromObject = (obj) => {
  for (var propName in obj) {
    if (obj[propName] === null || obj[propName] === undefined) {
      delete obj[propName];
    }
  }
  return obj;
};

const isRequired = (arr) => {
  if (arr === null) {
    return false;
  }
  for (let i = 0; i < arr.length; i++) {
    if (Object.keys(arr[i]).find((element) => element === "required")) {
      return true;
    }
  }
  return false;
};

const findDuplicateName = (arry, word) => {
  let count = 0;
  arry.forEach((obj) => {
    if (obj.name.includes(word)) {
      count++;
    }
  });

  return count;
};

const increaseNumberInString = (str) => {
  return str.replace(
    new RegExp(/\d+/g),
    Number(str.match(new RegExp(/\d+/g))[0]) + 1
  );
};

const decreaseNumberInString = (str) => {
  return str.replace(
    new RegExp(/\d+/g),
    Number(str.match(new RegExp(/\d+/g))[0]) - 1
  );
};

export const stringToObject = (obj) => {
  let newObj = {};

  Object.keys(obj).forEach((item) => {
    const arr = item.split(".");
    const value = obj[item];

    if (arr.length === 1) {
      newObj = {
        ...newObj,
        [arr[0]]: value,
      };
    }

    if (arr.length === 2) {
      let level2 = {};

      if (newObj[arr[0]]) {
        level2 = newObj[arr[0]];
      }

      newObj = {
        ...newObj,
        [arr[0]]: {
          ...level2,
          [arr[1]]: value,
        },
      };
    }

    if (arr.length === 3) {
      let level2 = {};
      let level3 = {};

      if (newObj[arr[0]]) {
        level2 = newObj[arr[0]];
        if (newObj[arr[0]][arr[1]]) {
          level3 = newObj[arr[0]][arr[1]];
        }
      }

      newObj = {
        ...newObj,
        [arr[0]]: {
          ...level2,
          [arr[1]]: {
            ...level3,
            [arr[2]]: value,
          },
        },
      };
    }

    if (arr.length === 4) {
      let level2 = {};
      let level3 = {};
      let level4 = {};

      if (newObj[arr[0]]) {
        level2 = newObj[arr[0]];
        if (newObj[arr[0]][arr[1]]) {
          level3 = newObj[arr[0]][arr[1]];
          if (newObj[arr[0]][arr[1]][arr[2]]) {
            level4 = newObj[arr[0]][arr[1]][arr[2]];
          }
        }
      }

      newObj = {
        ...newObj,
        [arr[0]]: {
          ...level2,
          [arr[1]]: {
            ...level3,
            [arr[2]]: {
              ...level4,
              [arr[3]]: value,
            },
          },
        },
      };
    }
  });

  return newObj;
};

export const notEmpty = (obj) => {
  if (obj) {
    if (Object.keys(obj).length > 0) {
      return true;
    }
  }
  return false;
};

/** API expects filterType "Search" as a string; Ant Design uses [value] arrays.
 *  Empty-only filter is `[null]` in the UI and becomes bare `null` for Search. */
const normalizeFiltersForApi = (filters, cols) => {
  if (!filters || typeof filters !== "object") return filters ?? {};
  if (!cols?.length) return { ...filters };

  const out = { ...filters };
  for (const col of cols) {
    if (col.filterType !== "Search") continue;
    const key = col.fieldName;
    const value = out[key];
    if (!Array.isArray(value)) continue;
    if (value.length === 0) {
      delete out[key];
    } else {
      // [null] → null means "IS NULL / not set" for the host API
      out[key] = value[0];
    }
  }
  return out;
};

const filterValueForTable = (col, value) => {
  // undefined / "" = no filter. Bare null = intentional empty-only filter.
  if (value === undefined || value === "") return null;
  if (value === null) return [null];
  if (col.filterType === "Search") {
    return Array.isArray(value) ? value : [value];
  }
  return value;
};

export {
  separationRules,
  capitalize,
  mapErrors,
  removeBaseUrl,
  removeNullFromObject,
  isRequired,
  findDuplicateName,
  increaseNumberInString,
  decreaseNumberInString,
  normalizeFiltersForApi,
  filterValueForTable,
};
