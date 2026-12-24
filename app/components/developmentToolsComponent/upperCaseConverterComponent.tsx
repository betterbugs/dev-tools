'use client';
import React from 'react';
import TextTransformWorkspace from './textTransformWorkspace';

const SAMPLE =
  'get /api/users?sort=name&filter=active\nplease check the login flow on safari.\ntags: qa, regression, p1';

const UpperCaseConverterComponent = () => (
  <TextTransformWorkspace
    fileName="text-uppercase-converter"
    transform={value => value.toUpperCase()}
    sample={SAMPLE}
  />
);

export default UpperCaseConverterComponent;
