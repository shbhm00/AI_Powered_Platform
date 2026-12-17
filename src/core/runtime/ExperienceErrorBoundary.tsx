import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export interface ExperienceErrorBoundaryProps {
  experienceId: string;
  version: string;
  children: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  onReset?: () => void;
}

interface ExperienceErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  retryCount: number;
}

/**
 * Isolates synchronous rendering/lifecycle exceptions to a single experience
 * so sibling experiences and the dashboard remain completely functional.
 *
 * Note: React Error Boundaries do not catch asynchronous promise rejections or
 * event-handler errors — each experience handles those internally.
 */
export class ExperienceErrorBoundary extends Component<
  ExperienceErrorBoundaryProps,
  ExperienceErrorBoundaryState
> {
  public state: ExperienceErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    retryCount: 0,
  };

  public static getDerivedStateFromError(
    error: Error,
  ): Partial<ExperienceErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.props.onError?.(error, errorInfo);
  }

  private readonly handleRetry = (): void => {
    this.setState(prev => ({
      hasError: false,
      errorMessage: '',
      retryCount: prev.retryCount + 1,
    }));
    this.props.onReset?.();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <View style={styles.container} testID="experience-error-boundary">
          <Text style={styles.title}>
            Rendering Error in {this.props.experienceId} ({this.props.version})
          </Text>
          <Text style={styles.message}>{this.state.errorMessage}</Text>
          <Text style={styles.isolationNote}>
            Isolated by ExperienceErrorBoundary — other experiences remain
            unaffected.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={this.handleRetry}
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Remount Experience</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <React.Fragment key={this.state.retryCount}>
        {this.props.children}
      </React.Fragment>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#991B1B',
    marginBottom: 4,
  },
  message: {
    fontSize: 13,
    color: '#B91C1C',
    marginBottom: 6,
  },
  isolationNote: {
    fontSize: 12,
    color: '#7F1D1D',
    marginBottom: 10,
  },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
