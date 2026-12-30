"use client";
import React from "react";
import { ConfigProvider, theme } from "antd";
import { useTheme } from "../../contexts/themeContext";

// antd draws the dropdown list itself, so it follows the site theme
const ToolSelectTheme = ({ children }: { children: React.ReactNode }) => {
  const { isLightTheme } = useTheme();
  return (
    <ConfigProvider
      theme={{
        algorithm: isLightTheme ? theme.defaultAlgorithm : theme.darkAlgorithm,
        token: {
          colorPrimary: "#00da92",
          colorBgContainer: isLightTheme ? "#ffffff" : "#000000",
          colorBgElevated: isLightTheme ? "#ffffff" : "#111111",
          controlHeight: 40,
          fontFamily: "inherit",
        },
        components: {
          Select: {
            optionSelectedBg: "rgba(0, 218, 146, 0.2)",
            optionActiveBg: "rgba(127, 127, 127, 0.18)",
          },
        },
      }}
    >
      {children}
    </ConfigProvider>
  );
};

export default ToolSelectTheme;
