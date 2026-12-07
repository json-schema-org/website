import React, { useState, useEffect, useRef } from 'react';
import {
  atomOneDark,
  atomOneLight,
} from 'react-syntax-highlighter/dist/cjs/styles/hljs';
import Highlight from 'react-syntax-highlighter';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import Image from 'next/image';
import { useTheme } from 'next-themes';
import { ChevronDown } from 'lucide-react';

async function fetchData() {
  const response = await fetch('/data/getting-started-examples.json');
  const data: SchemaOption[] = await response.json();

  const defaultSchemaData =
    data.find((item) => item.default === true) || data[0];

  const schemaResp = await fetch(defaultSchemaData.file);
  const schemaData = await schemaResp.json();

  const defaultInstanceData =
    defaultSchemaData.instances.find((instance) => instance.default === true) ||
    defaultSchemaData.instances[0];

  const instanceResp = await fetch(defaultInstanceData.file);
  const instanceData = await instanceResp.json();

  return {
    data,
    schemaData,
    instanceData,
    defaultSchemaFile: defaultSchemaData.file,
    defaultInstanceFile: defaultInstanceData.file,
    initialInstance: defaultSchemaData.instances,
    initialDetails: [
      defaultInstanceData.details,
      defaultInstanceData.valid,
    ] as [string, boolean],
  };
}

interface SchemaOption {
  name: string;
  default?: boolean;
  file: string;
  instances: InstanceOption[];
}

interface InstanceOption {
  name: string;
  default?: boolean;
  file: string;
  details: string;
  valid: boolean;
}

const GettingStarted = () => {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    fetchData()
      .then(
        ({
          data,
          schemaData,
          instanceData,
          defaultSchemaFile,
          defaultInstanceFile,
          initialInstance,
          initialDetails,
        }) => {
          setOptions(data);
          setSelectedSchemaFile(defaultSchemaFile);
          setSelectedInstanceFile(defaultInstanceFile);
          setFetchedSchema(schemaData);
          setFetchedInstance(instanceData);
          setInstances(initialInstance);
          setDetails(initialDetails);
          setMounted(true);
        },
      )
      .catch((e) => console.log('Error: ', e));
  }, []);

  const [options, setOptions] = useState<SchemaOption[]>([]);
  const [instances, setInstances] = useState<InstanceOption[]>([]);
  const [selectedSchemaFile, setSelectedSchemaFile] = useState('');
  const [selectedInstanceFile, setSelectedInstanceFile] = useState('');
  const [details, setDetails] = useState<[string, boolean]>(['', false]);
  const [fetchedSchema, setFetchedSchema] = useState<unknown>();
  const [fetchedInstance, setFetchedInstance] = useState<unknown>();

  const handleSchemaChange = async (
    e: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const schemaFile = e.target.value;
    setSelectedSchemaFile(schemaFile);
    const requestId = ++requestIdRef.current;

    const selectedSchema = options.find((schema) => schema.file === schemaFile);

    if (selectedSchema) {
      const schemaResponse = await fetch(schemaFile);
      const schData = await schemaResponse.json();
      if (requestId !== requestIdRef.current) return;

      const defaultInstance =
        selectedSchema.instances.find(
          (instance) => instance.default === true,
        ) || selectedSchema.instances[0];

      setFetchedSchema(schData);
      setInstances(selectedSchema.instances);

      if (defaultInstance) {
        setSelectedInstanceFile(defaultInstance.file);
        const instResp = await fetch(defaultInstance.file);
        const instData = await instResp.json();
        if (requestId !== requestIdRef.current) return;

        setFetchedInstance(instData);
        setDetails([defaultInstance.details, defaultInstance.valid]);
      } else {
        setSelectedInstanceFile('');
        setFetchedInstance(undefined);
        setDetails(['', false]);
      }
    } else {
      setInstances([]);
      setSelectedInstanceFile('');
      setFetchedSchema(undefined);
      setFetchedInstance(undefined);
      setDetails(['', false]);
    }
  };

  const handleInstanceChange = async (
    e: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const instanceFile = e.target.value;
    setSelectedInstanceFile(instanceFile);
    const requestId = ++requestIdRef.current;

    const selectedInstance = instances.find(
      (instance) => instance.file === instanceFile,
    );

    if (selectedInstance) {
      const instanceResponse = await fetch(instanceFile);
      const instanceData = await instanceResponse.json();
      if (requestId !== requestIdRef.current) return;

      setFetchedInstance(instanceData);
      setDetails([selectedInstance.details, selectedInstance.valid]);
    } else {
      setFetchedInstance(undefined);
      setDetails(['', false]);
    }
  };

  const createZip = async () => {
    try {
      const zip = new JSZip();
      zip.file('schema.json', JSON.stringify(fetchedSchema, null, 2));
      zip.file('instance.json', JSON.stringify(fetchedInstance, null, 2));

      zip.generateAsync({ type: 'blob' }).then((content) => {
        saveAs(content, 'getting-started-examples.zip');
      });
    } catch (e) {
      console.log('Error zipping files', e);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <>
      <div className='relative'>
        <div className='flex flex-col'>
          <div className='flex items-end flex-row justify-between mt-5 mb-3 '>
            <h2 className='text-h6 font-semibold mb-1 text-slate-900 dark:text-white'>
              JSON Schema
            </h2>

            <div className='select-wrap relative'>
              <label className='mr-2 max-sm:text-[12px] text-slate-700 dark:text-slate-300'>
                Select a Schema:
              </label>

              <div className='relative inline-block'>
                <select
                  name='Select a JSON Schema Validator'
                  className='p-2 pr-10 border dark:border-slate-300 border-slate-300 dark:bg-slate-900 bg-white text-slate-800 dark:text-white rounded-md max-sm:text-[12px] appearance-none'
                  id='Examples'
                  value={selectedSchemaFile}
                  onChange={handleSchemaChange}
                >
                  {options.map((option: any, id: number) => (
                    <option key={id} value={option.file}>
                      {option.name}
                    </option>
                  ))}
                </select>

                <ChevronDown className='w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none' />
              </div>
            </div>
          </div>

          <div className='overflow-x-auto flex-basis-0 max-w-full min-w-0 shrink lg:max-w-[800px] xl:max-w-[900px]'>
            <Highlight
              wrapLines={true}
              wrapLongLines={true}
              customStyle={{
                borderRadius: 10,
                paddingTop: 15,
                paddingBottom: 10,
                paddingLeft: 10,
                marginBottom: 20,
                maxWidth: '100%',
                backgroundColor:
                  resolvedTheme === 'dark' ? '#1e293b' : '#f8fafc',
                border:
                  resolvedTheme === 'dark'
                    ? '1px solid #374151'
                    : '1px solid #e2e8f0',
              }}
              lineNumberStyle={{
                marginRight: 10,
                color: resolvedTheme === 'dark' ? '#64748B' : '#94a3b8',
              }}
              style={resolvedTheme === 'dark' ? atomOneDark : atomOneLight}
              showLineNumbers
              startingLineNumber={1}
              lineProps={() => {
                const isHighlighted = false;
                return {
                  className: `${isHighlighted ? 'bg-code-editor-dark-highlight block ml-10 w-full' : ''} pr-8`,
                };
              }}
              codeTagProps={{
                className: 'mr-8',
              }}
            >
              {fetchedSchema !== undefined
                ? JSON.stringify(fetchedSchema, null, 2)
                : ''}
            </Highlight>
          </div>
        </div>
        <div className='flex flex-col'>
          <div className='flex items-end flex-row justify-between mt-5 mb-3 '>
            <h2 className='text-h6 font-semibold mb-1 text-slate-900 dark:text-white'>
              JSON Instance
            </h2>

            <div className='select-wrap relative'>
              <label className='mr-2 max-sm:text-[12px] text-slate-700 dark:text-slate-300'>
                Select an Instance:
              </label>

              <div className='relative inline-block'>
                <select
                  className='p-2 pr-10 border dark:border-slate-300 border-slate-300 dark:bg-slate-900 bg-white text-slate-800 dark:text-white rounded-md max-sm:text-[12px] appearance-none'
                  value={selectedInstanceFile}
                  onChange={handleInstanceChange}
                >
                  {instances.map((instance: any, id: number) => (
                    <option key={id} value={instance.file}>
                      {instance.name}
                    </option>
                  ))}
                </select>

                <ChevronDown className='w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none' />
              </div>
            </div>
          </div>

          <div className='overflow-x-auto flex-basis-0 max-w-full min-w-0 shrink lg:max-w-[800px] xl:max-w-[900px]'>
            <Highlight
              wrapLines={true}
              wrapLongLines={true}
              customStyle={{
                borderRadius: 10,
                paddingTop: 15,
                paddingBottom: 10,
                paddingLeft: 10,
                marginBottom: 20,
                maxWidth: '100%',
                backgroundColor:
                  resolvedTheme === 'dark' ? '#1e293b' : '#f8fafc',
                border:
                  resolvedTheme === 'dark'
                    ? '1px solid #374151'
                    : '1px solid #e2e8f0',
              }}
              lineNumberStyle={{
                marginRight: 10,
                color: resolvedTheme === 'dark' ? '#64748B' : '#94a3b8',
              }}
              style={resolvedTheme === 'dark' ? atomOneDark : atomOneLight}
              showLineNumbers
              startingLineNumber={1}
              lineProps={() => {
                const isHighlighted = false;
                return {
                  className: `${isHighlighted ? 'bg-code-editor-dark-highlight block ml-10 w-full' : ''} pr-8`,
                };
              }}
              codeTagProps={{
                className: 'mr-8',
              }}
            >
              {fetchedInstance !== undefined
                ? JSON.stringify(fetchedInstance, null, 2)
                : ''}
            </Highlight>
          </div>

          <h2 className='text-h6 font-semibold text-slate-900 dark:text-white'>
            Validation Result
          </h2>

          <div className='flex dark:bg-[#1e293b] bg-slate-100 justify-between items-center text-slate-800 dark:text-white font-medium flex-row border dark:border-slate-700 border-slate-300 p-5 rounded-xl'>
            <p className='text-slate-700 dark:text-slate-300'>{details[0]}</p>

            {details[1] ? (
              <Image
                src='/icons/green-tick.svg'
                alt='green tick'
                width={24}
                height={24}
                className='dark:brightness-100 brightness-90'
              />
            ) : (
              <Image
                src='/icons/red-cross.svg'
                alt='red cross'
                width={24}
                height={24}
                className='dark:brightness-100 brightness-90'
              />
            )}
          </div>
        </div>

        <button
          className='absolute right-0 my-4 text-[17px] bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md'
          onClick={createZip}
        >
          Download
        </button>
      </div>
    </>
  );
};

export default GettingStarted;
