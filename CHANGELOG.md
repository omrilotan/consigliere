# CHANGELOG

## 2.2.0

- Fix lost fields in error, circular and BigInt records
- Runtime `device` and `levels` setters take effect. Type fixes

## 2.1.0

- Support Levels as **readonly** list

## 2.0.0

- New typescript signature adds the Levels to the Logger class signature
- Drop support for older node versions

## 1.2.0

- Add "dynamicFields" option to allow dynamic fields to be added to the log record

## 1.1.0

- Typescript: Expose types ErrorFields and DefaultLevels

## 1.0.1

- Change build system with a flatter type definition file output

## 1.0.0

- Mature the package - no changes

## 0.6.0

- Add support for error cause

## 0.5.0

- Add constant fields to a logger instance

## 0.4.0

- Add type declarations
- Internally move to typescript

## 0.3.0

- Add parser functions to get the record in different formats
- Expose record level to "device" and "parser" through "this" reference
- Improved object record values normalisation

## 0.2.2

- Log objects and arrays
