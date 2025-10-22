'use client';

import { useRouter } from 'next/navigation';
import { Layout } from '@/components/layout/Layout';
import { ProjectForm } from '@/components/projects/ProjectForm';
import { CreateProjectData } from '@/types';

export default function CreateProjectPage() {
  const router = useRouter();

  const handleSubmit = async (data: CreateProjectData) => {
    try {
      console.log('Creating project:', data);
      
      // Validate required fields
      if (!data.projectId || !data.name) {
        alert('Project ID and Name are required fields');
        return;
      }
      
      // Call API to create project
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create project');
      }
      
      const result = await response.json();
      console.log('Project created successfully:', result.project);
      
      // Redirect to the new project page
      router.push(`/projects/${result.project.id}`);
    } catch (error) {
      console.error('Failed to create project:', error);
      alert(error instanceof Error ? error.message : 'Failed to create project');
    }
  };

  const handleCancel = () => {
    router.push('/projects');
  };

  return (
    <Layout>
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Create New Project</h1>
          <p className="text-gray-600 mt-1">Configure your AI image generation project</p>
        </div>
        
        <ProjectForm 
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      </div>
    </Layout>
  );
}
