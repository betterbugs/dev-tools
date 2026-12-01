"use client";

import React, { useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import ga from "./css/toolsGroupA.module.scss";

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  formattedJson?: string;
  statistics: {
    totalKeys: number;
    maxDepth: number;
    dataTypes: Record<string, number>;
  };
}

interface SchemaValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

const JsonValidator = () => {
  const [jsonInput, setJsonInput] = useState("");
  const [validationResults, setValidationResults] =
    useState<ValidationResult | null>(null);
  const [schemaInput, setSchemaInput] = useState("");
  const [schemaValidation, setSchemaValidation] =
    useState<SchemaValidationResult | null>(null);
  const [indentSize, setIndentSize] = useState(2);
  const [isLoading, setIsLoading] = useState(false);

  const validateJson = (jsonString: string): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];
    let parsedJson: any = null;
    let formattedJson = "";

    // Basic syntax validation
    try {
      parsedJson = JSON.parse(jsonString);
      formattedJson = JSON.stringify(parsedJson, null, indentSize);
    } catch (error: any) {
      errors.push(`Syntax Error: ${error.message}`);
      return {
        isValid: false,
        errors,
        warnings,
        statistics: { totalKeys: 0, maxDepth: 0, dataTypes: {} },
      };
    }

    // Advanced validations
    const statistics = analyzeJson(parsedJson);

    // Check for common issues
    if (typeof parsedJson === "string") {
      warnings.push(
        "Root element is a string. Consider if this should be an object or array."
      );
    }

    if (Array.isArray(parsedJson) && parsedJson.length === 0) {
      warnings.push("Array is empty.");
    }

    if (
      typeof parsedJson === "object" &&
      !Array.isArray(parsedJson) &&
      Object.keys(parsedJson).length === 0
    ) {
      warnings.push("Object is empty.");
    }

    // Check for potential issues
    checkForIssues(parsedJson, "", errors, warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      formattedJson,
      statistics,
    };
  };

  const analyzeJson = (
    obj: any,
    path = "",
    depth = 0
  ): {
    totalKeys: number;
    maxDepth: number;
    dataTypes: Record<string, number>;
  } => {
    let totalKeys = 0;
    let maxDepth = depth;
    const dataTypes: Record<string, number> = {};

    const analyze = (item: any, currentPath: string, currentDepth: number) => {
      const type = Array.isArray(item) ? "array" : typeof item;
      dataTypes[type] = (dataTypes[type] || 0) + 1;

      if (type === "object" && item !== null) {
        if (Array.isArray(item)) {
          totalKeys += item.length;
          item.forEach((value, index) => {
            analyze(value, `${currentPath}[${index}]`, currentDepth + 1);
          });
        } else {
          const keys = Object.keys(item);
          totalKeys += keys.length;
          keys.forEach((key) => {
            analyze(
              item[key],
              currentPath ? `${currentPath}.${key}` : key,
              currentDepth + 1
            );
          });
        }
        maxDepth = Math.max(maxDepth, currentDepth + 1);
      }
    };

    analyze(obj, path, depth);
    return { totalKeys, maxDepth, dataTypes };
  };

  const checkForIssues = (
    obj: any,
    path: string,
    errors: string[],
    warnings: string[]
  ) => {
    if (typeof obj === "object" && obj !== null) {
      if (Array.isArray(obj)) {
        obj.forEach((item, index) => {
          checkForIssues(item, `${path}[${index}]`, errors, warnings);
        });
      } else {
        Object.entries(obj).forEach(([key, value]) => {
          const currentPath = path ? `${path}.${key}` : key;

          // Check for empty strings
          if (value === "") {
            warnings.push(`Empty string at ${currentPath}`);
          }

          // Check for null values
          if (value === null) {
            warnings.push(`Null value at ${currentPath}`);
          }

          // Check for undefined (shouldn't exist in JSON)
          if (value === undefined) {
            errors.push(
              `Undefined value at ${currentPath} (undefined is not valid JSON)`
            );
          }

          // Check for duplicate keys (this is handled by JSON.parse, but we can warn about potential issues)
          if (typeof value === "object" && value !== null) {
            checkForIssues(value, currentPath, errors, warnings);
          }
        });
      }
    }
  };

  const validateAgainstSchema = (
    jsonString: string,
    schemaString: string
  ): SchemaValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      const json = JSON.parse(jsonString);
      const schema = JSON.parse(schemaString);

      // Basic schema validation (simplified version)
      if (schema.type) {
        const actualType = Array.isArray(json) ? "array" : typeof json;
        if (actualType !== schema.type) {
          errors.push(
            `Type mismatch: expected ${schema.type}, got ${actualType}`
          );
        }
      }

      if (schema.required && Array.isArray(schema.required)) {
        schema.required.forEach((field: string) => {
          if (!(field in json)) {
            errors.push(`Required field missing: ${field}`);
          }
        });
      }

      if (
        schema.properties &&
        typeof json === "object" &&
        !Array.isArray(json)
      ) {
        Object.entries(schema.properties).forEach(
          ([key, prop]: [string, any]) => {
            if (key in json) {
              const value = json[key];
              if (prop.type) {
                const actualType = Array.isArray(value)
                  ? "array"
                  : typeof value;
                if (actualType !== prop.type) {
                  errors.push(
                    `Property '${key}' type mismatch: expected ${prop.type}, got ${actualType}`
                  );
                }
              }
            }
          }
        );
      }
    } catch (error: any) {
      errors.push(`Schema validation error: ${error.message}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  };

  const handleValidate = () => {
    setIsLoading(true);
    setTimeout(() => {
      const results = validateJson(jsonInput);
      setValidationResults(results);
      setIsLoading(false);
    }, 100);
  };

  const handleSchemaValidate = () => {
    if (!schemaInput.trim()) return;

    setIsLoading(true);
    setTimeout(() => {
      const results = validateAgainstSchema(jsonInput, schemaInput);
      setSchemaValidation(results);
      setIsLoading(false);
    }, 100);
  };

  const handleSmartRepair = () => {
    let fixed = jsonInput;

    // 1. Standardize Unicode non-breaking spaces
    fixed = fixed.replace(/\u00A0/g, " ");

    // 2. Remove trailing commas
    fixed = fixed.replace(/,\s*([}\]])/g, "$1");

    // 3. Convert single quotes to double quotes (keys and values) & Add quotes to unquoted keys
    // We use a comprehensive regex to identify tokens and fix them
    fixed = fixed.replace(
      /("(?:[^\\"]|\\.)*")|('(?:[^\\']|\\.)*')|([a-zA-Z0-9_]+)\s*:/g,
      (match, doubleQuoted, singleQuoted, unquotedKey) => {
        if (doubleQuoted) {
          return doubleQuoted;
        }
        if (singleQuoted) {
          // Convert single quotes to double quotes, escaping internal double quotes
          const content = singleQuoted.slice(1, -1).replace(/"/g, '\\"');
          return `"${content}"`;
        }
        if (unquotedKey) {
          return `"${unquotedKey}":`;
        }
        return match;
      }
    );

    setJsonInput(fixed);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setJsonInput(content);
      };
      reader.readAsText(file);
    }
  };

  const handleSchemaFileUpload = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setSchemaInput(content);
      };
      reader.readAsText(file);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const downloadJson = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const clearAll = () => {
    setJsonInput("");
    setSchemaInput("");
    setValidationResults(null);
    setSchemaValidation(null);
  };

  const sampleSchemas = {
    user: JSON.stringify(
      {
        type: "object",
        required: ["id", "name", "email"],
        properties: {
          id: { type: "number" },
          name: { type: "string" },
          email: { type: "string" },
          age: { type: "number" },
          isActive: { type: "boolean" },
        },
      },
      null,
      2
    ),
    product: JSON.stringify(
      {
        type: "object",
        required: ["id", "title", "price"],
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          price: { type: "number" },
          category: { type: "string" },
          inStock: { type: "boolean" },
        },
      },
      null,
      2
    ),
  };

  const hasInput = jsonInput.trim().length > 0;
  const lineCount = jsonInput ? jsonInput.split("\n").length : 0;
  const results = validationResults;

  return (
    <div data-bleed="true">
      <div className={styles.tcTool}>
        {/* Input */}
        <section className={styles.tcPane}>
          <header className={styles.tcHead}>
            <label htmlFor="jv-input">Enter value</label>
            <div className={styles.tcActions}>
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className={styles.cxHidden}
                id="json-upload"
                tabIndex={-1}
              />
              <button
                type="button"
                onClick={() => document.getElementById("json-upload")?.click()}
              >
                Upload
              </button>
              <button
                type="button"
                onClick={() => setJsonInput("")}
                disabled={!jsonInput}
              >
                Clear
              </button>
            </div>
          </header>
          <textarea
            id="jv-input"
            className={ga.gaCode}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder="Paste your JSON here..."
            spellCheck={false}
            wrap="off"
          />
          <div className={ga.gaBar}>
            <span className={ga.gaFieldLabel}>Format</span>
            <select
              value={indentSize}
              onChange={(e) => setIndentSize(Number(e.target.value))}
              className={ga.gaField}
              aria-label="Format"
            >
              <option value={2}>Pretty (2 spaces)</option>
              <option value={4}>Pretty (4 spaces)</option>
              <option value={0}>Minified</option>
            </select>
            <button
              type="button"
              onClick={handleSmartRepair}
              disabled={!hasInput || isLoading}
              className={`${ga.gaBtn} ${ga.gaGrow}`}
            >
              {isLoading ? "Repairing..." : "Fix common errors"}
            </button>
            <button
              type="button"
              onClick={handleValidate}
              disabled={!hasInput || isLoading}
              className={`${ga.gaBtn} ${ga.gaBtnPrimary}`}
            >
              {isLoading ? "Validating..." : "Validate JSON"}
            </button>
          </div>
          <div className={styles.tcStatus}>
            <span>
              <b>{lineCount}</b> {lineCount === 1 ? "line" : "lines"}
            </span>
            <span>
              <b>{jsonInput.length}</b> {jsonInput.length === 1 ? "char" : "chars"}
            </span>
          </div>
        </section>

        <div className={styles.tcDivider} aria-hidden="true">
          <span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </div>

        {/* Result */}
        <section className={styles.tcPane} data-out="true">
          <header className={styles.tcHead}>
            <label>Result</label>
            <div className={styles.tcActions}>
              <button
                type="button"
                onClick={() => downloadJson(results?.formattedJson || "", "formatted.json")}
                disabled={!results?.formattedJson}
              >
                Download
              </button>
              <button
                type="button"
                className={styles.tcPrimary}
                onClick={() => copyToClipboard(results?.formattedJson || "")}
                disabled={!results?.formattedJson}
              >
                Copy
              </button>
            </div>
          </header>
          <div className={`${ga.gaBody} ${styles.scrollbar}`}>
            {results ? (
              <>
                <div className={ga.gaVerdict} data-ok={results.isValid}>
                  {results.isValid ? "Valid JSON" : "Invalid JSON"}
                </div>

                {results.errors.length > 0 && (
                  <div className={ga.gaSection}>
                    <h3 className={ga.gaTitle}>Errors</h3>
                    <ul className={ga.gaList}>
                      {results.errors.map((error, index) => (
                        <li key={index} className={`${ga.gaIssue} ${ga.gaMono}`} data-kind="error">
                          {error}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {results.warnings.length > 0 && (
                  <div className={ga.gaSection}>
                    <h3 className={ga.gaTitle}>Warnings</h3>
                    <ul className={ga.gaList}>
                      {results.warnings.map((warning, index) => (
                        <li key={index} className={`${ga.gaIssue} ${ga.gaMono}`} data-kind="warning">
                          {warning}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {results.formattedJson && (
                  <div className={ga.gaSection}>
                    <h3 className={ga.gaTitle}>Formatted JSON</h3>
                    <pre className={`${ga.gaPre} ${styles.scrollbar}`}>{results.formattedJson}</pre>
                  </div>
                )}

                <div className={ga.gaStats}>
                  <div className={ga.gaStat}>
                    <b>{results.statistics.totalKeys}</b>
                    <span>Keys</span>
                  </div>
                  <div className={ga.gaStat}>
                    <b>{results.statistics.maxDepth}</b>
                    <span>Depth</span>
                  </div>
                  <div className={ga.gaStat}>
                    <b>{Object.keys(results.statistics.dataTypes).length}</b>
                    <span>Types</span>
                  </div>
                </div>
              </>
            ) : (
              <p className={ga.gaEmpty}>
                Enter JSON data and click &#34;Validate JSON&#34; to see results
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Schema validation */}
      <div className={ga.gaWide}>
        <details className={ga.gaDetails}>
          <summary>Advanced options (schema validation)</summary>
          <div className={ga.gaSplit}>
            <div className={ga.gaCol}>
              <h3 className={ga.gaTitle}>Schema definition</h3>
              <div className={ga.gaChips}>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleSchemaFileUpload}
                  className={styles.cxHidden}
                  id="schema-upload"
                  tabIndex={-1}
                />
                <button
                  type="button"
                  className={ga.gaBtn}
                  onClick={() => document.getElementById("schema-upload")?.click()}
                >
                  Upload schema
                </button>
                <button
                  type="button"
                  className={ga.gaBtn}
                  onClick={() => setSchemaInput("")}
                  disabled={!schemaInput}
                >
                  Clear
                </button>
                <select
                  onChange={(e) =>
                    setSchemaInput(
                      sampleSchemas[e.target.value as keyof typeof sampleSchemas] || ""
                    )
                  }
                  className={ga.gaField}
                  aria-label="Sample schema"
                  defaultValue=""
                >
                  <option value="">Select sample schema</option>
                  <option value="user">User schema</option>
                  <option value="product">Product schema</option>
                </select>
              </div>
              <textarea
                value={schemaInput}
                onChange={(e) => setSchemaInput(e.target.value)}
                placeholder="Enter your JSON schema..."
                className={ga.gaSchemaIn}
                spellCheck={false}
              />
            </div>

            <div className={ga.gaCol}>
              <h3 className={ga.gaTitle}>Schema validation</h3>
              <button
                type="button"
                onClick={handleSchemaValidate}
                disabled={!hasInput || !schemaInput.trim() || isLoading}
                className={`${ga.gaBtn} ${ga.gaBtnPrimary}`}
              >
                Validate against schema
              </button>

              {schemaValidation && (
                <>
                  <div className={ga.gaVerdict} data-ok={schemaValidation.isValid}>
                    {schemaValidation.isValid ? "Schema valid" : "Schema invalid"}
                  </div>
                  {schemaValidation.errors.length > 0 && (
                    <ul className={ga.gaList}>
                      {schemaValidation.errors.map((error, index) => (
                        <li key={index} className={`${ga.gaIssue} ${ga.gaMono}`} data-kind="error">
                          {error}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          </div>
        </details>
      </div>

      {/* Actions */}
      <div className={`${ga.gaWide} ${ga.gaBar}`}>
        <button type="button" onClick={clearAll} className={`${ga.gaBtn} ${ga.gaGrow}`}>
          Clear all
        </button>
      </div>
    </div>
  );
};

export default JsonValidator;
