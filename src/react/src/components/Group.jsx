import React, { useState } from "react";
import { Button, Card, Row } from "antd";
import { DownOutlined, UpOutlined } from "@ant-design/icons";

import FormGroup from "./FormGroup";

function normalizeFieldOptions(options) {
  let opts = options;
  if (!opts) return {};
  for (let i = 0; i < 2 && typeof opts === "string"; i += 1) {
    try {
      opts = JSON.parse(opts);
    } catch {
      return {};
    }
  }
  if (opts && typeof opts === "object" && !Array.isArray(opts)) {
    return opts;
  }
  return {};
}

function isOptionEnabled(value) {
  if (value === true || value === 1 || value === "1" || value === "true") {
    return true;
  }
  if (typeof value === "string" && value.toLowerCase() === "true") {
    return true;
  }
  return false;
}

function isOptionDisabled(value) {
  return (
    value === false ||
    value === 0 ||
    value === "0" ||
    value === "false" ||
    (typeof value === "string" && value.toLowerCase() === "false")
  );
}

/**
 * options.plain / noCard / noBorder / borderless / showCard:false
 * → render fields without Card chrome (border, title bar, …)
 */
function resolveShowCard(options, showCardProp) {
  if (showCardProp === false) return false;

  const opts = normalizeFieldOptions(options);
  if (isOptionDisabled(opts.showCard)) return false;
  if (
    isOptionEnabled(opts.plain) ||
    isOptionEnabled(opts.noCard) ||
    isOptionEnabled(opts.noBorder) ||
    isOptionEnabled(opts.borderless)
  ) {
    return false;
  }
  return true;
}

const Group = ({ showCard = true, ...props }) => {
  const withCard = resolveShowCard(props.options, showCard);

  const fields = (
    <Row gutter={[16, 0]} data-cy={props.testId}>
      {props.children.map((field, index) => (
        <FormGroup
          addrow={props.addrow}
          removeRow={props.removeRow}
          loading={props.loading}
          index={[props.index, index]}
          pageType={props.pageType}
          key={index}
          form={props.form}
          {...field}
        />
      ))}
    </Row>
  );

  if (!withCard) {
    // User class from options is already on FormGroup's Col — don't duplicate it.
    return (
      <div className="group group--plain" data-cy={props.testId}>
        {fields}
      </div>
    );
  }

  const hasCollapseOption = props.options?.collapsed !== undefined;
  const [isCollapsed, setIsCollapsed] = useState(
    props.options?.collapsed === true
  );

  const cardContent = (
    <Row
      gutter={[16, 0]}
      style={hasCollapseOption && isCollapsed ? { display: "none" } : undefined}
    >
      {props.children.map((field, index) => (
        <FormGroup
          addrow={props.addrow}
          removeRow={props.removeRow}
          loading={props.loading}
          index={[props.index, index]}
          pageType={props.pageType}
          key={index}
          form={props.form}
          {...field}
        />
      ))}
    </Row>
  );

  return (
    <Card
      title={props.display}
      className="group"
      data-cy={props.testId}
      extra={
        hasCollapseOption ? (
          <Button
            type="primary"
            icon={isCollapsed ? <DownOutlined /> : <UpOutlined />}
            onClick={() => setIsCollapsed((prev) => !prev)}
          />
        ) : null
      }
    >
      {cardContent}
    </Card>
  );
};

export default Group;
