package com.stagepassport.backend.service;

import com.stagepassport.backend.dto.catalog.CatalogResponse;
import com.stagepassport.backend.dto.catalog.CatalogSyncRowRequest;
import com.stagepassport.backend.dto.performance.ArtistGenreSyncRequest;
import com.stagepassport.backend.dto.performance.ArtistGenreSyncResponse;
import com.stagepassport.backend.dto.performance.FullPerformanceBatchRequest;
import com.stagepassport.backend.dto.performance.FullPerformanceBatchResponse;
import com.stagepassport.backend.dto.performance.PerformanceRequest;
import com.stagepassport.backend.dto.performance.PerformanceResponse;
import com.stagepassport.backend.dto.performance.PerformanceUpdateRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class PerformanceService {

    private final SqlPerformanceService sqlPerformanceService;
    private final SqlCatalogService sqlCatalogService;

    public PerformanceService(
            SqlPerformanceService sqlPerformanceService,
            SqlCatalogService sqlCatalogService
    ) {
        this.sqlPerformanceService = sqlPerformanceService;
        this.sqlCatalogService = sqlCatalogService;
    }

    public List<PerformanceResponse> getPerformancesForUser(String uid) throws Exception {
        return sqlPerformanceService.findByUserId(uid);
    }

    public PerformanceResponse createPerformanceForUser(
        String uid,
        PerformanceRequest request
	) throws Exception {
		return sqlPerformanceService.createPerformance(uid, request);
	}

    public List<PerformanceResponse> createPerformancesForUser(
        String uid,
        List<PerformanceRequest> requests
	) throws Exception {
		return sqlPerformanceService.createManyPerformances(uid, requests);
	}

    public void updatePerformanceForUser(
			String uid,
			String performanceId,
			PerformanceRequest request
	) throws Exception {
		sqlPerformanceService.updatePerformance(uid, performanceId, request);
	}

	public void deletePerformanceForUser(
			String uid,
			String performanceId
	) throws Exception {
		sqlPerformanceService.deletePerformance(uid, performanceId);
	}

	public List<PerformanceResponse> updatePerformancesForUser(
			String uid,
			List<PerformanceUpdateRequest> updates
	) throws Exception {
		return sqlPerformanceService.updateManyPerformances(uid, updates);
	}

	public void deletePerformancesForUser(
			String uid,
			List<String> performanceIds
	) throws Exception {
		sqlPerformanceService.deleteManyPerformances(uid, performanceIds);
	}

    public ArtistGenreSyncResponse syncGenresByArtist(
            String uid,
            ArtistGenreSyncRequest request
    ) throws Exception {
        String genre = request.genre() == null ? "" : request.genre().trim();
        String subGenre = request.subGenre() == null ? "" : request.subGenre().trim();

        List<PerformanceResponse> updatedPerformances =
                sqlPerformanceService.updateGenresByArtist(
                        uid,
                        request.artistName(),
                        genre,
                        subGenre
                );
        sqlCatalogService.syncCatalog(
                uid,
                List.of(new CatalogSyncRowRequest(
                        "",
                        "",
                        genre,
                        subGenre,
                        "",
                        List.of()
                ))
        );
        CatalogResponse catalog = sqlCatalogService.findByUserId(uid);

        return new ArtistGenreSyncResponse(updatedPerformances, catalog);
    }

    public FullPerformanceBatchResponse createBatchFull(
			String uid,
			FullPerformanceBatchRequest request
	) throws Exception {
		List<PerformanceResponse> created =
                sqlPerformanceService.createManyPerformances(uid, request.performances());

		List<PerformanceResponse> updated = new ArrayList<>();

		if (request.syncArtistGenres()) {
			for (PerformanceRequest performance : request.performances()) {
                updated.addAll(
                        sqlPerformanceService.updateGenresByArtist(
                                uid,
                                performance.artist(),
                                performance.genre(),
                                performance.subGenre()
                        )
                );
			}
		}

		List<CatalogSyncRowRequest> catalogRows = request.performances()
				.stream()
				.map(row -> new CatalogSyncRowRequest(
						row.venue(),
						row.city(),
						row.genre(),
						row.subGenre(),
						row.billing(),
					row.tags()
				))
				.toList();

		sqlCatalogService.syncCatalog(uid, catalogRows);
        CatalogResponse catalog = sqlCatalogService.findByUserId(uid);

		return new FullPerformanceBatchResponse(
				created,
				updated,
				catalog
		);
	}
}
