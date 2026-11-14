import { ReactNode, ReactPortal, useContext, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { HtmlCustomAnnotation, ISciChartSurfaceBase, ISciChartSurfaceNative, SciChartSurfaceBase } from "scichart";
import { SciChartSurfaceContext } from "../../../../src";

/** Props of {@link SciChartReactAnnotation} */
export interface ISciChartReactAnnotationProps {
    /** Id of an {@link HtmlCustomAnnotation} in the parent surface's `annotations` collection */
    annotationId: string;
    /** Content rendered into the annotation's `htmlElement` */
    children?: ReactNode;
}

/** 2D and 3D surfaces have an `annotations` collection; pie surfaces do not */
const isNativeSurface = (surface: ISciChartSurfaceBase | undefined): surface is ISciChartSurfaceNative =>
    surface instanceof SciChartSurfaceBase;

const findHtmlCustomAnnotation = (
    surface: ISciChartSurfaceNative,
    annotationId: string
): HtmlCustomAnnotation | undefined => {
    const annotation = surface.annotations.getById(annotationId);

    return annotation instanceof HtmlCustomAnnotation ? annotation : undefined;
};

/**
 * Renders its children into the `htmlElement` of an {@link HtmlCustomAnnotation} found by id
 * in the `annotations` collection of the parent 2D or 3D surface.
 *
 * The annotation is created, added and removed by chart code; this component only renders content into it.
 * Renders nothing while the surface has no {@link HtmlCustomAnnotation} with that id,
 * and follows the collection when the annotation is removed, added again or replaced by a new instance.
 *
 * @remarks SciChart sets `pointer-events: none` on the annotation layer, so mouse events pass through
 * the content to the chart (e.g. for dragging an editable annotation). An element that sets
 * `pointer-events: auto` gets clicks and hover, but the chart no longer receives mouse events over it.
 */
export function SciChartReactAnnotation(props: ISciChartReactAnnotationProps): ReactPortal | null {
    const { annotationId, children } = props;
    const contextSurface = useContext(SciChartSurfaceContext)?.sciChartSurface;
    const surface = isNativeSurface(contextSurface) ? contextSurface : undefined;
    const [annotation, setAnnotation] = useState<HtmlCustomAnnotation | undefined>(() =>
        surface ? findHtmlCustomAnnotation(surface, annotationId) : undefined
    );

    useLayoutEffect((): (() => void) | undefined => {
        if (!surface) {
            return undefined;
        }

        const sync = (): void => setAnnotation(findHtmlCustomAnnotation(surface, annotationId));

        // catches collection changes between render and subscribe, and annotationId changes
        sync();
        surface.annotations.collectionChanged.subscribe(sync);

        return (): void => surface.annotations.collectionChanged.unsubscribe(sync);
    }, [surface, annotationId]);

    if (!annotation) {
        return null;
    }

    return createPortal(children, annotation.htmlElement);
}
