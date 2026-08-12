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
import com.stagepassport.backend.repository.CatalogRepository;
import com.stagepassport.backend.repository.PerformanceRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class PerformanceService {

    private final PerformanceRepository performanceRepository;
    private final CatalogRepository catalogRepository;
    private final SqlPerformanceService sqlPerformanceService;
    private final SqlCatalogService sqlCatalogService;

    public PerformanceService(
            PerformanceRepository performanceRepository,
            CatalogRepository catalogRepository,
            SqlPerformanceService sqlPerformanceService,
            SqlCatalogService sqlCatalogService
    ) {
        this.performanceRepository = performanceRepository;
        this.catalogRepository = catalogRepository;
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
		PerformanceResponse created = performanceRepository.insert(uid, request);
        sqlPerformanceService.createFromPerformance(uid, created);

		return findRequiredSqlPerformances(uid, List.of(created.id())).get(0);
	}

    public List<PerformanceResponse> createPerformancesForUser(
        String uid,
        List<PerformanceRequest> requests
	) throws Exception {
		List<PerformanceResponse> created =
				performanceRepository.insertMany(uid, requests);
		sqlPerformanceService.createManyFromPerformances(uid, created);

		return findRequiredSqlPerformances(uid, performanceIds(created));
	}

    public void updatePerformanceForUser(
			String uid,
			String performanceId,
			PerformanceRequest request
	) throws Exception {
		performanceRepository.update(uid, performanceId, request);
		sqlPerformanceService.updatePerformance(uid, performanceId, request);
	}

	public void deletePerformanceForUser(
			String uid,
			String performanceId
	) throws Exception {
		performanceRepository.delete(uid, performanceId);
		sqlPerformanceService.deletePerformance(uid, performanceId);
	}

	public List<PerformanceResponse> updatePerformancesForUser(
			String uid,
			List<PerformanceUpdateRequest> updates
	) throws Exception {
		performanceRepository.updateMany(uid, updates);
		return sqlPerformanceService.updateManyPerformances(uid, updates);
	}

	public void deletePerformancesForUser(
			String uid,
			List<String> performanceIds
	) throws Exception {
		performanceRepository.deleteMany(uid, performanceIds);
		sqlPerformanceService.deleteManyPerformances(uid, performanceIds);
	}

    public ArtistGenreSyncResponse syncGenresByArtist(
            String uid,
            ArtistGenreSyncRequest request
    ) throws Exception {
        String genre = request.genre() == null ? "" : request.genre().trim();
        String subGenre = request.subGenre() == null ? "" : request.subGenre().trim();

        performanceRepository.updateGenresByArtist(
                uid,
                request.artistName(),
                genre,
                subGenre
        );

        catalogRepository.syncCatalogDocuments(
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
				performanceRepository.insertMany(uid, request.performances());
		sqlPerformanceService.createManyFromPerformances(uid, created);
        List<PerformanceResponse> createdFromSql =
                findRequiredSqlPerformances(uid, performanceIds(created));

		List<PerformanceResponse> updated = new ArrayList<>();

		if (request.syncArtistGenres()) {
			for (PerformanceRequest performance : request.performances()) {
                performanceRepository.updateGenresByArtist(
                        uid,
                        performance.artist(),
                        performance.genre(),
                        performance.subGenre()
                );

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

		catalogRepository.syncCatalogDocuments(uid, catalogRows);
		sqlCatalogService.syncCatalog(uid, catalogRows);
        CatalogResponse catalog = sqlCatalogService.findByUserId(uid);

		return new FullPerformanceBatchResponse(
				createdFromSql,
				updated,
				catalog
		);
	}

    private List<String> performanceIds(List<PerformanceResponse> performances) {
        if (performances == null || performances.isEmpty()) {
            return List.of();
        }

        return performances.stream()
                .map(PerformanceResponse::id)
                .toList();
    }

    private List<PerformanceResponse> findRequiredSqlPerformances(
            String uid,
            List<String> performanceIds
    ) {
        if (performanceIds == null || performanceIds.isEmpty()) {
            return List.of();
        }

        List<PerformanceResponse> performances =
                sqlPerformanceService.findByIds(uid, performanceIds);

        if (performances.size() != performanceIds.size()) {
            throw new IllegalStateException("Postgres read did not return every expected performance.");
        }

        return performances;
    }
}
