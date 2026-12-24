'use client';
import React from 'react';
import TextTransformWorkspace from './textTransformWorkspace';

const SAMPLE =
  'GET /API/Users?Sort=NAME&Filter=ACTIVE\nPlease Check The Login Flow On SAFARI.\nTags: QA, Regression, P1';

const LowerCaseConverterComponent = () => (
  <TextTransformWorkspace
    fileName="text-lowercase-converter"
    transform={value => value.toLowerCase()}
    sample={SAMPLE}
  />
);

export default LowerCaseConverterComponent;
